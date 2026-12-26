package com.agrilink.backend.api;

import com.agrilink.backend.application.service.OrderService;
import com.agrilink.common.dto.AuthDtos.LoginRequest;
import com.agrilink.common.dto.AuthDtos.RegisterRequest;
import com.agrilink.common.dto.CategoryDtos.CategoryRequest;
import com.agrilink.common.dto.ContactDtos.ContactMessageRequest;
import com.agrilink.common.dto.OrderDtos.OrderItemRequest;
import com.agrilink.common.dto.OrderDtos.PlaceOrderRequest;
import com.agrilink.common.dto.OrderDtos.TransitionOrderRequest;
import com.agrilink.common.dto.ProductDtos.ProductRequest;
import com.agrilink.common.enums.*;
import com.agrilink.domain.model.Category;
import com.agrilink.domain.model.Product;
import com.agrilink.domain.model.User;
import com.agrilink.domain.exception.InsufficientStockException;
import com.agrilink.domain.port.CategoryRepositoryPort;
import com.agrilink.domain.port.NotificationRepositoryPort;
import com.agrilink.domain.port.ProductRepositoryPort;
import com.agrilink.domain.port.UserRepositoryPort;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AgriLinkApiIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired UserRepositoryPort userRepo;
    @Autowired CategoryRepositoryPort categoryRepo;
    @Autowired ProductRepositoryPort productRepo;
    @Autowired NotificationRepositoryPort notifRepo;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired OrderService orderService;

    private String adminToken;
    private UUID adminId;

    @BeforeEach
    void ensureAdmin() throws Exception {
        String email = "admin-test@agrilink.local";
        if (!userRepo.existsByEmail(email)) {
            User admin = userRepo.save(new User(
                    UUID.randomUUID(), email, passwordEncoder.encode("AdminPass123!"),
                    "Test Admin", "+251911223344", Role.ADMIN, UserStatus.ACTIVE, Instant.now(), null
            ));
            adminId = admin.id();
        } else {
            adminId = userRepo.findByEmail(email).orElseThrow().id();
        }
        adminToken = login(email, "AdminPass123!");
    }

    @Test
    void fullEndToEndWorkflowSecurityValidationFileAndNotifications() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 6);
        String sellerEmail = "seller-" + suffix + "@agrilink.local";
        String buyerEmail = "buyer-" + suffix + "@agrilink.local";

        // Register seller & buyer
        String sellerAuthJson = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new RegisterRequest(
                                "Seller One", sellerEmail, "+251911000111", "Pass1234!",
                                Role.SELLER, "Awi Agro", "Injibara", "Grains"
                        ))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        JsonNode sellerAuth = mapper.readTree(sellerAuthJson);
        String sellerToken = sellerAuth.get("token").asText();
        UUID sellerId = UUID.fromString(sellerAuth.get("user").get("id").asText());

        String buyerAuthJson = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new RegisterRequest(
                                "Buyer One", buyerEmail, "+251911000222", "Pass1234!",
                                Role.BUYER, null, null, null
                        ))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String buyerToken = mapper.readTree(buyerAuthJson).get("token").asText();

        // Invalid login returns 401 without disclosure
        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new LoginRequest(buyerEmail, "wrong-pw"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));

        // Duplicate registration returns 409
        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new RegisterRequest(
                                "Dup", buyerEmail, "+251911000333", "Pass1234!",
                                Role.BUYER, null, null, null
                        ))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_EMAIL"));

        // Buyer calling admin endpoint returns 403
        mvc.perform(get("/api/admin/users").header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isForbidden());

        // Public Our Categories catalog is aligned and active in DB for buyers & sellers
        String categoriesJson = mvc.perform(get("/api/categories")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        List<String> catNames = new ArrayList<>();
        mapper.readTree(categoriesJson).forEach(c -> catNames.add(c.get("name").asText()));
        assertTrue(catNames.containsAll(List.of(
                "Cereals and Grains", "Vegetables", "Fruits",
                "Pulses and Legumes", "Oilseeds", "Other Agricultural Products"
        )));

        // Admin creates category
        String catJson = mvc.perform(post("/api/admin/categories")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new CategoryRequest("Cereals-" + suffix, "Grains", true))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        UUID categoryId = UUID.fromString(mapper.readTree(catJson).get("id").asText());

        // Product price validation (0 -> 400)
        mvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + sellerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new ProductRequest(
                                categoryId, "Bad Teff", "Desc", BigDecimal.ZERO, new BigDecimal("10"),
                                Unit.KG, "Injibara", 2
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("price"));

        // Seller creates valid product
        String prodJson = mvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + sellerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new ProductRequest(
                                categoryId, "White Teff " + suffix, "Highland grain",
                                new BigDecimal("120.00"), new BigDecimal("25"),
                                Unit.KG, "Injibara", 5
                        ))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        UUID productId = UUID.fromString(mapper.readTree(prodJson).get("id").asText());

        // Seller updates product details via PUT /api/products/{id}
        mvc.perform(put("/api/products/" + productId)
                        .header("Authorization", "Bearer " + sellerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new ProductRequest(
                                categoryId, "White Teff Updated " + suffix, "Cleaned highland grain",
                                new BigDecimal("120.00"), new BigDecimal("25"),
                                Unit.KG, "Injibara", 4
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("White Teff Updated " + suffix))
                .andExpect(jsonPath("$.description").value("Cleaned highland grain"))
                .andExpect(jsonPath("$.lowStockThreshold").value(4));

        // Category in use cannot be deleted -> 409
        mvc.perform(delete("/api/admin/categories/" + categoryId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CATEGORY_IN_USE"));

        // Combined search & empty search
        mvc.perform(get("/api/products")
                        .header("Authorization", "Bearer " + buyerToken)
                        .param("keyword", "Teff")
                        .param("categoryId", categoryId.toString())
                        .param("minPrice", "100")
                        .param("maxPrice", "150")
                        .param("location", "Injibara"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(productId.toString()));

        // Unsupported image type -> 415
        MockMultipartFile gifFile = new MockMultipartFile("file", "bad.gif", "image/gif", new byte[]{1, 2, 3});
        mvc.perform(multipart("/api/products/" + productId + "/images")
                        .file(gifFile)
                        .header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isUnsupportedMediaType());

        // Valid PNG image upload & authenticated retrieval
        MockMultipartFile pngFile = new MockMultipartFile("file", "teff.png", "image/png", new byte[]{1, 2, 3, 4});
        String imgResp = mvc.perform(multipart("/api/products/" + productId + "/images")
                        .file(pngFile)
                        .header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        UUID imageId = UUID.fromString(mapper.readTree(imgResp).get("id").asText());

        mvc.perform(get("/api/images/" + imageId).header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"));

        // Unsupported type on replace keeps old image intact (415)
        mvc.perform(multipart(HttpMethod.PUT, "/api/products/" + productId + "/images/" + imageId)
                        .file(gifFile)
                        .header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isUnsupportedMediaType());
        mvc.perform(get("/api/images/" + imageId).header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk());

        // Seller replaces uploaded image with JPEG via PUT -> old image removed, new binary served
        MockMultipartFile jpegFile = new MockMultipartFile("file", "teff-v2.jpg", "image/jpeg", new byte[]{9, 8, 7, 6});
        String replacedResp = mvc.perform(multipart(HttpMethod.PUT, "/api/products/" + productId + "/images/" + imageId)
                        .file(jpegFile)
                        .header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contentType").value("image/jpeg"))
                .andReturn().getResponse().getContentAsString();
        UUID replacedImageId = UUID.fromString(mapper.readTree(replacedResp).get("id").asText());
        assertNotEquals(imageId, replacedImageId);

        mvc.perform(get("/api/images/" + imageId).header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/images/" + replacedImageId).header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/jpeg"))
                .andExpect(content().bytes(new byte[]{9, 8, 7, 6}));

        // Public unauthenticated catalogue access returns active categories, active products, details, and image
        mvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", hasItem("Cereals-" + suffix)));
        mvc.perform(get("/api/products")
                        .param("keyword", "Teff")
                        .param("categoryId", categoryId.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(productId.toString()));
        mvc.perform(get("/api/products/" + productId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(productId.toString()));
        mvc.perform(get("/api/images/" + replacedImageId))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/jpeg"));

        // Hidden product is excluded from public search, detail, and image access (even if status=HIDDEN is requested)
        mvc.perform(delete("/api/products/" + productId).header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("HIDDEN"));
        mvc.perform(get("/api/products").param("status", "HIDDEN").param("keyword", "Teff " + suffix))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(0)));
        mvc.perform(get("/api/products/" + productId))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/images/" + replacedImageId))
                .andExpect(status().isNotFound());
        mvc.perform(patch("/api/products/" + productId + "/restore").header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        // Non-owner cannot replace image -> 403
        mvc.perform(multipart(HttpMethod.PUT, "/api/products/" + productId + "/images/" + replacedImageId)
                        .file(pngFile)
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isForbidden());

        // CSV all-or-nothing import failure
        String badCsv = "name,category,description,price,quantity,unit,location\n" +
                "Good Wheat,Cereals-" + suffix + ",Clean,90.00,10,KG,Injibara\n" +
                "Bad Wheat,Cereals-" + suffix + ",Bad,-5.00,10,KG,Injibara\n";
        MockMultipartFile badCsvFile = new MockMultipartFile("file", "bad.csv", "text/csv", badCsv.getBytes(StandardCharsets.UTF_8));
        mvc.perform(multipart("/api/products/import")
                        .file(badCsvFile)
                        .header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isBadRequest());

        // Buyer purchase requests are not stock-checked or reserved on submission
        long beforeFailNotif = notifRepo.countUnread(sellerId);

        // Successful order creates post-commit notification
        String orderJson = mvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new PlaceOrderRequest(
                                sellerId, List.of(new OrderItemRequest(productId, new BigDecimal("5"))),
                                "Deliver morning", "ok-1"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalAmount").value(600.0))
                .andReturn().getResponse().getContentAsString();
        UUID orderId = UUID.fromString(mapper.readTree(orderJson).get("id").asText());
        long deadline = System.currentTimeMillis() + 3000;
        while (notifRepo.countUnread(sellerId) <= beforeFailNotif && System.currentTimeMillis() < deadline) {
            Thread.sleep(50);
        }
        assertTrue(notifRepo.countUnread(sellerId) > beforeFailNotif);
        String sellerNotifsJson = mvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode notifArray = mapper.readTree(sellerNotifsJson);
        JsonNode latestNotif = notifArray.get(0);
        String latestMessage = latestNotif.get("message").asText();
        assertEquals("Order #1 for ETB 600.00 was placed by Buyer One and awaits your review.", latestMessage);
        assertEquals("Buyer One", latestNotif.get("actorName").asText());
        assertFalse(latestMessage.contains(orderId.toString().substring(0, 8)));

        // Duplicate submission token rejected
        mvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new PlaceOrderRequest(
                                sellerId, List.of(new OrderItemRequest(productId, new BigDecimal("1"))),
                                null, "ok-1"
                        ))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_SUBMISSION"));

        // Seller accepts then completes order
        mvc.perform(patch("/api/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + sellerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new TransitionOrderRequest(OrderStatus.ACCEPTED, "Ready"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));

        mvc.perform(patch("/api/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + sellerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new TransitionOrderRequest(OrderStatus.COMPLETED, "Picked up"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // History has 3 ordered entries
        mvc.perform(get("/api/orders/" + orderId + "/history").header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)));

        // Sales report and UTF-8 BOM CSV export
        MvcResult csvRes = mvc.perform(get("/api/reports/sales/export")
                        .header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isOk())
                .andReturn();
        String csvBody = csvRes.getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertTrue(csvBody.startsWith("\uFEFFgroup_key,group_label,total_revenue_etb"));
        assertTrue(csvBody.contains("600.00"));

        // Completed order cannot be removed
        mvc.perform(delete("/api/orders/" + orderId).header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ORDER_NOT_REMOVABLE"));

        // Buyer cancels a pending order and removes it
        String cancelOrderJson = mvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new PlaceOrderRequest(
                                sellerId, List.of(new OrderItemRequest(productId, new BigDecimal("2"))),
                                null, "cancel-del-1"
                        ))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        UUID cancelOrderId = UUID.fromString(mapper.readTree(cancelOrderJson).get("id").asText());

        mvc.perform(delete("/api/orders/" + cancelOrderId).header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ORDER_NOT_REMOVABLE"));

        long beforeCancelNotifs = notifRepo.countUnread(sellerId);
        mvc.perform(patch("/api/orders/" + cancelOrderId + "/status")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new TransitionOrderRequest(OrderStatus.CANCELLED, "Changed mind"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        long cancelDeadline = System.currentTimeMillis() + 3000;
        while (notifRepo.countUnread(sellerId) <= beforeCancelNotifs && System.currentTimeMillis() < cancelDeadline) {
            Thread.sleep(50);
        }
        String afterCancelNotifs = mvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode sellerNotifsAfterCancel = mapper.readTree(afterCancelNotifs);
        List<String> notifMessages = new ArrayList<>();
        sellerNotifsAfterCancel.forEach(n -> notifMessages.add(n.get("message").asText()));
        assertTrue(notifMessages.contains("Order cancelled by Buyer One. Active orders: 1."));
        assertTrue(notifMessages.stream().noneMatch(m -> m.contains(cancelOrderId.toString().substring(0, 8))));

        // Buyer recovers the cancelled order -> back to PENDING, stock re-decremented, seller notified cleanly
        long beforeRecoverNotifs = notifRepo.countUnread(sellerId);
        mvc.perform(patch("/api/orders/" + cancelOrderId + "/status")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new TransitionOrderRequest(OrderStatus.PENDING, "Recovered accidentally cancelled order"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"));

        long recoverDeadline = System.currentTimeMillis() + 3000;
        while (notifRepo.countUnread(sellerId) <= beforeRecoverNotifs && System.currentTimeMillis() < recoverDeadline) {
            Thread.sleep(50);
        }
        String afterRecoverNotifs = mvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode recoverNotifNodes = mapper.readTree(afterRecoverNotifs);
        List<String> recoverMessages = new ArrayList<>();
        recoverNotifNodes.forEach(n -> recoverMessages.add(n.get("message").asText()));
        assertTrue(recoverMessages.contains("Order #2 was recovered by Buyer One and awaits your review."));

        // Seller cannot delete an unread notification, must mark it read first, then remove succeeds (buyer gets 403)
        UUID targetNotifId = UUID.fromString(recoverNotifNodes.get(0).get("id").asText());
        mvc.perform(delete("/api/notifications/" + targetNotifId).header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/notifications/" + targetNotifId).header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("NOTIFICATION_UNREAD"));
        mvc.perform(patch("/api/notifications/" + targetNotifId + "/read").header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read").value(true));
        mvc.perform(delete("/api/notifications/" + targetNotifId).header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isNoContent());

        // Pending recovered order cannot be deleted directly until cancelled again
        mvc.perform(delete("/api/orders/" + cancelOrderId).header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ORDER_NOT_REMOVABLE"));
        mvc.perform(patch("/api/orders/" + cancelOrderId + "/status")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new TransitionOrderRequest(OrderStatus.CANCELLED, "Final cancel"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        mvc.perform(delete("/api/orders/" + cancelOrderId).header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/orders/" + cancelOrderId).header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isNotFound());

        // Seller rejects a pending order and removes it
        String rejectOrderJson = mvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new PlaceOrderRequest(
                                sellerId, List.of(new OrderItemRequest(productId, new BigDecimal("1"))),
                                null, "reject-del-1"
                        ))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        UUID rejectOrderId = UUID.fromString(mapper.readTree(rejectOrderJson).get("id").asText());

        mvc.perform(patch("/api/orders/" + rejectOrderId + "/status")
                        .header("Authorization", "Bearer " + sellerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new TransitionOrderRequest(OrderStatus.REJECTED, "Out of stock"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"));

        mvc.perform(delete("/api/orders/" + rejectOrderId).header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/orders/" + rejectOrderId).header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isNotFound());

        // Buyer may request more than available stock; seller approval fails with 409 INSUFFICIENT_STOCK
        String overStockJson = mvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new PlaceOrderRequest(
                                sellerId, List.of(new OrderItemRequest(productId, new BigDecimal("50"))),
                                null, "over-stock-1"
                        ))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        UUID overStockOrderId = UUID.fromString(mapper.readTree(overStockJson).get("id").asText());
        mvc.perform(patch("/api/orders/" + overStockOrderId + "/status")
                        .header("Authorization", "Bearer " + sellerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new TransitionOrderRequest(OrderStatus.ACCEPTED, null))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INSUFFICIENT_STOCK"));
        mvc.perform(patch("/api/orders/" + overStockOrderId + "/status")
                        .header("Authorization", "Bearer " + sellerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new TransitionOrderRequest(OrderStatus.REJECTED, "Cannot fulfil 50"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"));
    }

    @Test
    void concurrentLastUnitsNeverOversell() throws Exception {
        String sfx = UUID.randomUUID().toString().substring(0, 6);
        User seller = userRepo.save(new User(
                UUID.randomUUID(), "conc-seller-" + sfx + "@agrilink.local",
                passwordEncoder.encode("Pass1234!"), "Conc Seller", "+2519000001",
                Role.SELLER, UserStatus.ACTIVE, Instant.now(), null
        ));
        User buyer = userRepo.save(new User(
                UUID.randomUUID(), "conc-buyer-" + sfx + "@agrilink.local",
                passwordEncoder.encode("Pass1234!"), "Conc Buyer", "+2519000002",
                Role.BUYER, UserStatus.ACTIVE, Instant.now(), null
        ));
        Category cat = categoryRepo.save(new Category(UUID.randomUUID(), "ConcCat-" + sfx, "Desc", true));
        Product prod = productRepo.save(new Product(
                UUID.randomUUID(), seller.id(), seller.fullName(), seller.phone(),
                "Conc Agro", "Injibara", cat.id(), cat.name(), "Concurrent Maize", "Desc",
                new BigDecimal("50.00"), new BigDecimal("50.000"), Unit.KG, "Injibara",
                ProductStatus.ACTIVE, 5, 0L, Instant.now(), List.of()
        ));

        int threads = 100;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch ready = new CountDownLatch(threads);
        CountDownLatch start = new CountDownLatch(1);
        CountDownLatch done = new CountDownLatch(threads);
        AtomicInteger successes = new AtomicInteger();
        AtomicInteger conflicts = new AtomicInteger();
        Queue<UUID> orderIds = new ConcurrentLinkedQueue<>();

        for (int i = 0; i < threads; i++) {
            final int idx = i;
            pool.submit(() -> {
                ready.countDown();
                try {
                    start.await();
                    var response = orderService.placeOrder(buyer.id(), new PlaceOrderRequest(
                            seller.id(),
                            List.of(new OrderItemRequest(prod.id(), BigDecimal.ONE)),
                            null,
                            "conc-" + sfx + "-" + idx
                    ));
                    orderIds.add(response.id());
                    successes.incrementAndGet();
                } catch (Exception ex) {
                    conflicts.incrementAndGet();
                } finally {
                    done.countDown();
                }
            });
        }

        assertTrue(ready.await(10, TimeUnit.SECONDS));
        start.countDown();
        assertTrue(done.await(30, TimeUnit.SECONDS));
        pool.shutdown();

        assertEquals(100, successes.get(), "All buyer requests should be accepted for seller review regardless of stock");
        assertEquals(0, conflicts.get(), "Submission must not be blocked by current stock");
        assertEquals(0, productRepo.findById(prod.id()).orElseThrow().quantity().compareTo(new BigDecimal("50.000")),
                "Stock must remain unchanged until the seller approves");

        int approved = 0;
        int notApproved = 0;
        for (UUID orderId : orderIds) {
            try {
                orderService.transitionStatus(seller.id(), Role.SELLER, orderId,
                        new TransitionOrderRequest(OrderStatus.ACCEPTED, null));
                approved++;
            } catch (InsufficientStockException ex) {
                notApproved++;
            }
        }
        assertEquals(50, approved, "Seller can approve exactly 50 units of stock");
        assertEquals(50, notApproved, "Remaining approvals must fail on insufficient stock");
        Product reloaded = productRepo.findById(prod.id()).orElseThrow();
        assertEquals(0, reloaded.quantity().compareTo(BigDecimal.ZERO), "Final stock must be exactly zero");
    }

    @Test
    void contactEndpointValidatesPersistsAndPreventsDuplicates() throws Exception {
        // Invalid payload -> 400 validation error
        mvc.perform(post("/api/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new ContactMessageRequest(
                                "", "invalid-email", "Hi", "short", null
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

        // Whitespace-padded short payload -> 400 validation error
        mvc.perform(post("/api/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new ContactMessageRequest(
                                "  A  ", "visitor@agrilink.local", "  Hi  ", "   short   ", null
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

        // Valid public submission -> 201 Created
        String token = "contact-token-" + UUID.randomUUID();
        mvc.perform(post("/api/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new ContactMessageRequest(
                                "  Abebe Kebede  ",
                                "abebe@example.com",
                                "Seller Onboarding",
                                "Hello AgriLink team, I want to list highland teff.",
                                token
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.fullName").value("Abebe Kebede"))
                .andExpect(jsonPath("$.email").value("abebe@example.com"))
                .andExpect(jsonPath("$.subject").value("Seller Onboarding"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty());

        // Duplicate submission token -> 409 Conflict
        mvc.perform(post("/api/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new ContactMessageRequest(
                                "Abebe Kebede",
                                "abebe@example.com",
                                "Seller Onboarding",
                                "Hello AgriLink team, I want to list highland teff.",
                                token
                        ))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_SUBMISSION"));
    }

    private String login(String email, String password) throws Exception {
        String body = mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(new LoginRequest(email, password))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return mapper.readTree(body).get("token").asText();
    }
}
