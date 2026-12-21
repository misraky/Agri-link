package com.agrilink.backend.application.service;

import com.agrilink.backend.api.mapper.DtoMapper;
import com.agrilink.backend.infrastructure.UserPrincipal;
import com.agrilink.common.dto.PageResponse;
import com.agrilink.common.dto.ProductDtos.*;
import com.agrilink.common.enums.ProductStatus;
import com.agrilink.common.enums.Role;
import com.agrilink.common.enums.Unit;
import com.agrilink.common.enums.UserStatus;
import com.agrilink.domain.exception.*;
import com.agrilink.domain.model.Category;
import com.agrilink.domain.model.Product;
import com.agrilink.domain.model.ProductImage;
import com.agrilink.domain.model.ProductSearchCriteria;
import com.agrilink.domain.port.CategoryRepositoryPort;
import com.agrilink.domain.port.FileStoragePort;
import com.agrilink.domain.port.ProductRepositoryPort;
import com.agrilink.domain.port.UserRepositoryPort;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ProductService {
    private static final long MAX_IMAGE_BYTES = 5L * 1024 * 1024;
    private static final int MAX_IMAGES_PER_PRODUCT = 5;
    private static final Map<String, String> ALLOWED_MIME_EXT = Map.of(
            "image/png", "png",
            "image/jpeg", "jpg",
            "image/webp", "webp"
    );

    private final ProductRepositoryPort productRepo;
    private final CategoryRepositoryPort categoryRepo;
    private final UserRepositoryPort userRepo;
    private final FileStoragePort fileStorage;

    public ProductService(ProductRepositoryPort productRepo,
                          CategoryRepositoryPort categoryRepo,
                          UserRepositoryPort userRepo,
                          FileStoragePort fileStorage) {
        this.productRepo = productRepo;
        this.categoryRepo = categoryRepo;
        this.userRepo = userRepo;
        this.fileStorage = fileStorage;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> search(String keyword, UUID categoryId, BigDecimal minPrice,
                                                BigDecimal maxPrice, String location, UUID sellerId,
                                                ProductStatus status, boolean onlyInStock,
                                                int page, int size, String sortBy, String sortDir) {
        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw new ValidationException("Minimum price cannot exceed maximum price.");
        }
        ProductStatus effectiveStatus = status != null ? status : ProductStatus.ACTIVE;
        var criteria = new ProductSearchCriteria(keyword, categoryId, minPrice, maxPrice, location, sellerId, effectiveStatus, onlyInStock);
        PageResponse<Product> res = productRepo.search(criteria, page, size, sortBy, sortDir);
        return new PageResponse<>(
                res.items().stream().map(DtoMapper::toProductResponse).toList(),
                res.page(), res.size(), res.totalElements(), res.totalPages()
        );
    }

    @Transactional(readOnly = true)
    public ProductResponse getById(UUID productId) {
        return getById(productId, null);
    }

    @Transactional(readOnly = true)
    public ProductResponse getById(UUID productId, UserPrincipal principal) {
        Product p = productRepo.findById(productId)
                .orElseThrow(() -> new NotFoundException("Product not found."));
        if (!canViewProduct(p, principal)) {
            throw new NotFoundException("Product not found.");
        }
        return DtoMapper.toProductResponse(p);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> listLowStockForSeller(UUID sellerId) {
        return productRepo.findLowStockBySeller(sellerId).stream()
                .map(DtoMapper::toProductResponse)
                .toList();
    }

    @Transactional
    public ProductResponse create(UUID sellerId, ProductRequest req) {
        var seller = userRepo.findById(sellerId)
                .orElseThrow(() -> new NotFoundException("Seller account not found."));
        Category category = categoryRepo.findById(req.categoryId())
                .orElseThrow(() -> new NotFoundException("Category not found."));
        if (!category.active()) {
            throw new ValidationException("Cannot list a product under an inactive category.");
        }
        var sp = seller.sellerProfile();
        Product created = new Product(
                UUID.randomUUID(),
                sellerId,
                seller.fullName(),
                seller.phone(),
                sp != null ? sp.businessName() : seller.fullName(),
                sp != null ? sp.location() : req.location().trim(),
                category.id(),
                category.name(),
                req.name().trim(),
                req.description() != null ? req.description().trim() : "",
                req.price(),
                req.quantity(),
                req.unit(),
                req.location().trim(),
                ProductStatus.ACTIVE,
                req.lowStockThreshold() != null ? req.lowStockThreshold() : 5,
                0L,
                Instant.now(),
                List.of()
        );
        return DtoMapper.toProductResponse(productRepo.save(created));
    }

    @Transactional
    public ProductResponse update(UUID sellerId, UUID productId, ProductRequest req) {
        Product existing = loadOwnedProduct(sellerId, productId, "You can only modify your own products.");
        Category category = categoryRepo.findById(req.categoryId())
                .orElseThrow(() -> new NotFoundException("Category not found."));
        Product updated = new Product(
                existing.id(), existing.sellerId(), existing.sellerName(), existing.sellerPhone(),
                existing.sellerBusinessName(), existing.sellerLocation(),
                category.id(), category.name(),
                req.name().trim(),
                req.description() != null ? req.description().trim() : "",
                req.price(), req.quantity(), req.unit(), req.location().trim(),
                existing.status(),
                req.lowStockThreshold() != null ? req.lowStockThreshold() : existing.lowStockThreshold(),
                existing.version(), existing.createdAt(), existing.images()
        );
        return DtoMapper.toProductResponse(productRepo.save(updated));
    }

    @Transactional
    public ProductResponse setHidden(UUID sellerId, UUID productId, boolean hidden) {
        Product existing = loadOwnedProduct(sellerId, productId, "You can only change visibility of your own products.");
        ProductStatus next = hidden ? ProductStatus.HIDDEN : ProductStatus.ACTIVE;
        Product updated = new Product(
                existing.id(), existing.sellerId(), existing.sellerName(), existing.sellerPhone(),
                existing.sellerBusinessName(), existing.sellerLocation(),
                existing.categoryId(), existing.categoryName(),
                existing.name(), existing.description(), existing.price(), existing.quantity(),
                existing.unit(), existing.location(), next, existing.lowStockThreshold(),
                existing.version(), existing.createdAt(), existing.images()
        );
        return DtoMapper.toProductResponse(productRepo.save(updated));
    }

    @Transactional
    public ProductImageDto uploadImage(UUID sellerId, UUID productId, MultipartFile file) {
        loadOwnedProduct(sellerId, productId, "You can only upload images to your own products.");
        ValidatedImage validated = validateImageFile(file);
        if (productRepo.countImages(productId) >= MAX_IMAGES_PER_PRODUCT) {
            throw new ConflictException("IMAGE_LIMIT_EXCEEDED", "A maximum of 5 images is allowed per product.");
        }
        return storeAndPersistImage(productId, file, validated, Instant.now());
    }

    @Transactional
    public ProductImageDto replaceImage(UUID sellerId, UUID productId, UUID imageId, MultipartFile file) {
        loadOwnedProduct(sellerId, productId, "You can only update images on your own products.");
        ProductImage existing = productRepo.findImageById(imageId)
                .orElseThrow(() -> new NotFoundException("Product image not found."));
        if (!existing.productId().equals(productId)) {
            throw new NotFoundException("Image does not belong to this product.");
        }
        ValidatedImage validated = validateImageFile(file);
        ProductImageDto saved = storeAndPersistImage(productId, file, validated, existing.uploadedAt());
        productRepo.deleteImage(imageId);
        fileStorage.deleteQuietly(existing.filePath());
        return saved;
    }

    @Transactional(readOnly = true)
    public ImageBinary loadImage(UUID imageId) {
        return loadImage(imageId, null);
    }

    @Transactional(readOnly = true)
    public ImageBinary loadImage(UUID imageId, UserPrincipal principal) {
        ProductImage img = productRepo.findImageById(imageId)
                .orElseThrow(() -> new NotFoundException("Product image not found."));
        Product product = productRepo.findById(img.productId())
                .orElseThrow(() -> new NotFoundException("Product image not found."));
        if (!canViewProduct(product, principal)) {
            throw new NotFoundException("Product image not found.");
        }
        byte[] bytes = fileStorage.loadProductImage(img.filePath());
        return new ImageBinary(img.contentType(), bytes);
    }

    private boolean canViewProduct(Product p, UserPrincipal principal) {
        if (principal != null && (principal.role() == Role.ADMIN
                || (principal.role() == Role.SELLER && principal.id().equals(p.sellerId())))) {
            return true;
        }
        if (p.status() != ProductStatus.ACTIVE) {
            return false;
        }
        boolean categoryActive = categoryRepo.findById(p.categoryId()).map(Category::active).orElse(false);
        boolean sellerActive = userRepo.findById(p.sellerId()).map(u -> u.status() == UserStatus.ACTIVE).orElse(false);
        return categoryActive && sellerActive;
    }

    @Transactional
    public void deleteImage(UUID sellerId, UUID productId, UUID imageId) {
        loadOwnedProduct(sellerId, productId, "You can only remove images from your own products.");
        ProductImage img = productRepo.findImageById(imageId)
                .orElseThrow(() -> new NotFoundException("Product image not found."));
        if (!img.productId().equals(productId)) {
            throw new NotFoundException("Image does not belong to this product.");
        }
        productRepo.deleteImage(imageId);
        fileStorage.deleteQuietly(img.filePath());
    }

    private Product loadOwnedProduct(UUID sellerId, UUID productId, String forbiddenMessage) {
        Product product = productRepo.findById(productId)
                .orElseThrow(() -> new NotFoundException("Product not found."));
        if (!product.sellerId().equals(sellerId)) {
            throw new ForbiddenException(forbiddenMessage);
        }
        return product;
    }

    private ValidatedImage validateImageFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ValidationException("Please select an image file to upload.");
        }
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new FileTooLargeException("Product images must not exceed 5 MB.");
        }
        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
        String ext = ALLOWED_MIME_EXT.get(contentType);
        if (ext == null) {
            throw new UnsupportedFileTypeException("Only PNG, JPEG, and WebP images are supported.");
        }
        return new ValidatedImage(contentType, ext);
    }

    private ProductImageDto storeAndPersistImage(UUID productId, MultipartFile file,
                                                  ValidatedImage validated, Instant slotTimestamp) {
        String relativePath;
        try (InputStream is = file.getInputStream()) {
            relativePath = fileStorage.storeProductImage(productId, validated.ext(), is);
        } catch (IOException ex) {
            throw new FileStorageException("Could not read uploaded image stream.");
        }

        try {
            ProductImage saved = productRepo.saveImage(new ProductImage(
                    UUID.randomUUID(), productId, relativePath, validated.contentType(), file.getSize(), slotTimestamp
            ));
            return new ProductImageDto(saved.id(), saved.contentType(), saved.sizeBytes(), saved.uploadedAt());
        } catch (RuntimeException ex) {
            fileStorage.deleteQuietly(relativePath);
            throw ex;
        }
    }

    private record ValidatedImage(String contentType, String ext) {}

    /**
     * All-or-nothing CSV import using BufferedReader with line-level validation feedback.
     */
    @Transactional
    public CsvImportResult importCsv(UUID sellerId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ValidationException("Please provide a non-empty CSV file.");
        }
        var seller = userRepo.findById(sellerId)
                .orElseThrow(() -> new NotFoundException("Seller account not found."));
        var sp = seller.sellerProfile();
        List<Category> categories = categoryRepo.findAll(true);
        Map<String, Category> catByName = new HashMap<>();
        for (Category c : categories) {
            catByName.put(c.name().toLowerCase(), c);
        }
        registerLegacyCategoryAlias(catByName, "cereals & grains", "cereals and grains");
        registerLegacyCategoryAlias(catByName, "pulses & legumes", "pulses and legumes");
        registerLegacyCategoryAlias(catByName, "honey & dairy", "other agricultural products");

        List<Product> toSave = new ArrayList<>();
        List<CsvImportError> errors = new ArrayList<>();

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String header = reader.readLine();
            if (header == null) {
                throw new ValidationException("CSV file is empty.");
            }
            String cleanHeader = header.replace("\uFEFF", "").trim().toLowerCase();
            if (!cleanHeader.equals("name,category,description,price,quantity,unit,location")) {
                throw new ValidationException(
                        "Invalid CSV header. Expected: name,category,description,price,quantity,unit,location"
                );
            }
            String line;
            int lineNumber = 1;
            while ((line = reader.readLine()) != null) {
                lineNumber++;
                if (line.isBlank()) continue;
                List<String> cols = parseCsvLine(line);
                if (cols.size() != 7) {
                    errors.add(new CsvImportError(lineNumber, "Expected 7 columns, found " + cols.size()));
                    continue;
                }
                String name = cols.get(0).trim();
                String catName = cols.get(1).trim();
                String desc = cols.get(2).trim();
                String priceStr = cols.get(3).trim();
                String qtyStr = cols.get(4).trim();
                String unitStr = cols.get(5).trim().toUpperCase();
                String location = cols.get(6).trim();

                if (name.length() < 2) {
                    errors.add(new CsvImportError(lineNumber, "Product name must be at least 2 characters."));
                    continue;
                }
                Category cat = catByName.get(catName.toLowerCase());
                if (cat == null) {
                    errors.add(new CsvImportError(lineNumber, "Unknown or inactive category: " + catName));
                    continue;
                }
                BigDecimal price;
                BigDecimal qty;
                Unit unit;
                try {
                    price = new BigDecimal(priceStr);
                    if (price.compareTo(BigDecimal.ZERO) <= 0) {
                        errors.add(new CsvImportError(lineNumber, "Price must be greater than zero."));
                        continue;
                    }
                } catch (NumberFormatException ex) {
                    errors.add(new CsvImportError(lineNumber, "Invalid numeric price: " + priceStr));
                    continue;
                }
                try {
                    qty = new BigDecimal(qtyStr);
                    if (qty.compareTo(BigDecimal.ZERO) < 0) {
                        errors.add(new CsvImportError(lineNumber, "Quantity cannot be negative."));
                        continue;
                    }
                } catch (NumberFormatException ex) {
                    errors.add(new CsvImportError(lineNumber, "Invalid numeric quantity: " + qtyStr));
                    continue;
                }
                try {
                    unit = Unit.valueOf(unitStr);
                } catch (IllegalArgumentException ex) {
                    errors.add(new CsvImportError(lineNumber, "Unsupported unit: " + unitStr));
                    continue;
                }
                if (location.length() < 2) {
                    errors.add(new CsvImportError(lineNumber, "Location is required."));
                    continue;
                }

                toSave.add(new Product(
                        UUID.randomUUID(), sellerId, seller.fullName(), seller.phone(),
                        sp != null ? sp.businessName() : seller.fullName(),
                        sp != null ? sp.location() : location,
                        cat.id(), cat.name(), name, desc, price, qty, unit, location,
                        ProductStatus.ACTIVE, 5, 0L, Instant.now(), List.of()
                ));
            }
        } catch (IOException ex) {
            throw new FileStorageException("Could not read CSV import stream.");
        }

        if (!errors.isEmpty()) {
            String summary = errors.stream()
                    .map(e -> "Line " + e.lineNumber() + ": " + e.reason())
                    .reduce((a, b) -> a + "; " + b)
                    .orElse("CSV validation failed.");
            throw new ValidationException(
                    "CSV import aborted (all-or-nothing): " + summary,
                    errors.stream()
                            .map(e -> new com.agrilink.common.error.ApiError.FieldErrorDetail(
                                    "line_" + e.lineNumber(), e.reason()))
                            .toList()
            );
        }
        productRepo.saveAll(toSave);
        return new CsvImportResult(toSave.size(), List.of());
    }

    private void registerLegacyCategoryAlias(Map<String, Category> catByName, String aliasKey, String canonicalKey) {
        if (!catByName.containsKey(aliasKey) && catByName.containsKey(canonicalKey)) {
            catByName.put(aliasKey, catByName.get(canonicalKey));
        }
    }

    private List<String> parseCsvLine(String line) {
        List<String> out = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    cur.append('"');
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (c == ',' && !inQuotes) {
                out.add(cur.toString());
                cur.setLength(0);
            } else {
                cur.append(c);
            }
        }
        out.add(cur.toString());
        return out;
    }

    public record ImageBinary(String contentType, byte[] bytes) {}
}
