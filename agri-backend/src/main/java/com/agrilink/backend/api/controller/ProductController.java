package com.agrilink.backend.api.controller;

import com.agrilink.backend.application.service.ProductService;
import com.agrilink.backend.infrastructure.UserPrincipal;
import com.agrilink.common.dto.PageResponse;
import com.agrilink.common.dto.ProductDtos.*;
import com.agrilink.common.enums.ProductStatus;
import com.agrilink.common.enums.Role;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class ProductController {
    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping("/api/products")
    public PageResponse<ProductResponse> search(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) UUID sellerId,
            @RequestParam(required = false) ProductStatus status,
            @RequestParam(defaultValue = "false") boolean onlyInStock,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        ProductStatus effectiveStatus = ProductStatus.ACTIVE;
        if (status != null && principal != null && (principal.role() == Role.ADMIN
                || (principal.role() == Role.SELLER && principal.id().equals(sellerId)))) {
            effectiveStatus = status;
        }
        return productService.search(keyword, categoryId, minPrice, maxPrice, location,
                sellerId, effectiveStatus, onlyInStock, page, size, sortBy, sortDir);
    }

    @GetMapping("/api/products/{id}")
    public ProductResponse getById(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        return productService.getById(id, principal);
    }

    @PreAuthorize("hasRole('SELLER')")
    @GetMapping("/api/products/mine/low-stock")
    public List<ProductResponse> lowStock(@AuthenticationPrincipal UserPrincipal principal) {
        return productService.listLowStockForSeller(principal.id());
    }

    @PreAuthorize("hasRole('SELLER')")
    @PostMapping("/api/products")
    public ResponseEntity<ProductResponse> create(@AuthenticationPrincipal UserPrincipal principal,
                                                  @Valid @RequestBody ProductRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.create(principal.id(), request));
    }

    @PreAuthorize("hasRole('SELLER')")
    @PutMapping("/api/products/{id}")
    public ProductResponse update(@AuthenticationPrincipal UserPrincipal principal,
                                  @PathVariable UUID id,
                                  @Valid @RequestBody ProductRequest request) {
        return productService.update(principal.id(), id, request);
    }

    @PreAuthorize("hasRole('SELLER')")
    @DeleteMapping("/api/products/{id}")
    public ProductResponse hide(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        return productService.setHidden(principal.id(), id, true);
    }

    @PreAuthorize("hasRole('SELLER')")
    @PatchMapping("/api/products/{id}/restore")
    public ProductResponse restore(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        return productService.setHidden(principal.id(), id, false);
    }

    @PreAuthorize("hasRole('SELLER')")
    @PostMapping(value = "/api/products/{id}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProductImageDto> uploadImage(@AuthenticationPrincipal UserPrincipal principal,
                                                       @PathVariable UUID id,
                                                       @RequestParam("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(productService.uploadImage(principal.id(), id, file));
    }

    @PreAuthorize("hasRole('SELLER')")
    @PutMapping(value = "/api/products/{productId}/images/{imageId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProductImageDto replaceImage(@AuthenticationPrincipal UserPrincipal principal,
                                        @PathVariable UUID productId,
                                        @PathVariable UUID imageId,
                                        @RequestParam("file") MultipartFile file) {
        return productService.replaceImage(principal.id(), productId, imageId, file);
    }

    @PreAuthorize("hasRole('SELLER')")
    @DeleteMapping("/api/products/{productId}/images/{imageId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteImage(@AuthenticationPrincipal UserPrincipal principal,
                            @PathVariable UUID productId,
                            @PathVariable UUID imageId) {
        productService.deleteImage(principal.id(), productId, imageId);
    }

    @GetMapping("/api/images/{imageId}")
    public ResponseEntity<byte[]> loadImage(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID imageId) {
        var bin = productService.loadImage(imageId, principal);
        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "private, max-age=300")
                .contentType(MediaType.parseMediaType(bin.contentType()))
                .body(bin.bytes());
    }

    @PreAuthorize("hasRole('SELLER')")
    @PostMapping(value = "/api/products/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public CsvImportResult importCsv(@AuthenticationPrincipal UserPrincipal principal,
                                     @RequestParam("file") MultipartFile file) {
        return productService.importCsv(principal.id(), file);
    }
}
