package com.agrilink.backend.config;

import com.agrilink.common.enums.ProductStatus;
import com.agrilink.common.enums.Role;
import com.agrilink.common.enums.Unit;
import com.agrilink.common.enums.UserStatus;
import com.agrilink.domain.model.Category;
import com.agrilink.domain.model.Product;
import com.agrilink.domain.model.SellerProfile;
import com.agrilink.domain.model.User;
import com.agrilink.domain.port.CategoryRepositoryPort;
import com.agrilink.domain.port.ProductRepositoryPort;
import com.agrilink.domain.port.UserRepositoryPort;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seeds representative sample categories, sellers, buyer, and admin when running with the 'dev' profile.
 */
@Component
@Profile("dev")
public class DevSeedInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DevSeedInitializer.class);

    private final UserRepositoryPort userRepo;
    private final CategoryRepositoryPort categoryRepo;
    private final ProductRepositoryPort productRepo;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties properties;

    public DevSeedInitializer(UserRepositoryPort userRepo,
                              CategoryRepositoryPort categoryRepo,
                              ProductRepositoryPort productRepo,
                              PasswordEncoder passwordEncoder,
                              AppProperties properties) {
        this.userRepo = userRepo;
        this.categoryRepo = categoryRepo;
        this.productRepo = productRepo;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!userRepo.existsByEmail(properties.seed().adminEmail())) {
            userRepo.save(new User(
                    UUID.randomUUID(),
                    properties.seed().adminEmail(),
                    passwordEncoder.encode(properties.seed().adminPassword()),
                    "AgriLink Platform Admin",
                    "+251911000001",
                    Role.ADMIN,
                    UserStatus.ACTIVE,
                    Instant.now(),
                    null
            ));
        }

        Category cereals = ensureCategory("Cereals and Grains", "Cereals & Grains",
                "Staple highland and lowland grains including teff, maize, wheat, barley, and sorghum.");
        Category vegetables = ensureCategory("Vegetables", null,
                "Farm-fresh red onions, potatoes, tomatoes, peppers, and seasonal market vegetables.");
        ensureCategory("Fruits", null,
                "Fresh orchard and seasonal produce supplied directly by local growers and cooperatives.");
        Category pulses = ensureCategory("Pulses and Legumes", "Pulses & Legumes",
                "Protein-rich dried chickpeas, lentils, fava beans, and haricot beans in bulk or retail.");
        ensureCategory("Oilseeds", null,
                "Quality oilseed crops such as sesame, niger seed, flaxseed, and sunflower harvests.");
        Category otherProducts = ensureCategory("Other Agricultural Products", "Honey & Dairy",
                "Natural forest honey, dairy products, spices, and other farm-origin commodities.");

        if (!userRepo.existsByEmail("seller@agrilink.local")) {
            User seller = userRepo.save(new User(
                    UUID.randomUUID(),
                    "seller@agrilink.local",
                    passwordEncoder.encode("Seller@12345"),
                    "Abebe Kebede",
                    "+251918112233",
                    Role.SELLER,
                    UserStatus.ACTIVE,
                    Instant.now(),
                    new SellerProfile(null, "Awi Highland Agro Produce", "Injibara, Awi Zone",
                            "Direct producer and collector of highland cereals, potatoes, and natural honey.")
            ));

            if (!userRepo.existsByEmail("buyer@agrilink.local")) {
                userRepo.save(new User(
                        UUID.randomUUID(),
                        "buyer@agrilink.local",
                        passwordEncoder.encode("Buyer@12345"),
                        "Tigist Alemu",
                        "+251918445566",
                        Role.BUYER,
                        UserStatus.ACTIVE,
                        Instant.now(),
                        null
                ));
            }

            List<Product> samples = List.of(
                    sampleProduct(seller, cereals, "White Magna Teff", "Grade-A cleaned highland white teff.", "9800.00", "45.000", Unit.QUINTAL, "Injibara", 5),
                    sampleProduct(seller, cereals, "White Maize", "Dry, clean white maize suitable for milling.", "4200.00", "60.000", Unit.QUINTAL, "Tilili", 8),
                    sampleProduct(seller, vegetables, "Red Shallot Onions", "Freshly harvested dry red onions.", "85.00", "320.000", Unit.KG, "Chagni", 25),
                    sampleProduct(seller, vegetables, "Highland Potatoes", "Sorted medium-large ware potatoes.", "42.00", "500.000", Unit.KG, "Injibara", 30),
                    sampleProduct(seller, pulses, "Red Kidney Beans", "Clean dry beans packed in 50 kg bags.", "5400.00", "22.000", Unit.BAG, "Kosober", 4),
                    sampleProduct(seller, otherProducts, "Awi Forest White Honey", "Unprocessed highland white honey.", "720.00", "35.000", Unit.KG, "Banja", 5)
            );
            productRepo.saveAll(samples);
            log.info("Seeded sample AgriLink users and {} products under dev profile.", samples.size());
        }
    }

    private Category ensureCategory(String canonicalName, String legacyAlias, String description) {
        return categoryRepo.findByNameIgnoreCase(canonicalName)
                .or(() -> legacyAlias != null ? categoryRepo.findByNameIgnoreCase(legacyAlias) : java.util.Optional.empty())
                .map(existing -> {
                    if (existing.name().equals(canonicalName) && existing.active()) {
                        return existing;
                    }
                    return categoryRepo.save(new Category(existing.id(), canonicalName, description, true));
                })
                .orElseGet(() -> categoryRepo.save(new Category(UUID.randomUUID(), canonicalName, description, true)));
    }

    private Product sampleProduct(User seller, Category cat, String name, String desc,
                                  String price, String qty, Unit unit, String loc, int threshold) {
        return new Product(
                UUID.randomUUID(), seller.id(), seller.fullName(), seller.phone(),
                seller.sellerProfile().businessName(), seller.sellerProfile().location(),
                cat.id(), cat.name(), name, desc,
                new BigDecimal(price), new BigDecimal(qty), unit, loc,
                ProductStatus.ACTIVE, threshold, 0L, Instant.now(), List.of()
        );
    }
}
