package com.agrilink.backend.api.controller;

import com.agrilink.backend.application.service.CategoryService;
import com.agrilink.backend.infrastructure.UserPrincipal;
import com.agrilink.common.dto.CategoryDtos.CategoryRequest;
import com.agrilink.common.dto.CategoryDtos.CategoryResponse;
import com.agrilink.common.enums.Role;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
public class CategoryController {
    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping("/api/categories")
    public List<CategoryResponse> list(@AuthenticationPrincipal UserPrincipal principal,
                                       @RequestParam(defaultValue = "false") boolean includeInactive) {
        boolean onlyActive = !includeInactive || principal == null || principal.role() != Role.ADMIN;
        return categoryService.list(onlyActive);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/api/admin/categories")
    public ResponseEntity<CategoryResponse> create(@AuthenticationPrincipal UserPrincipal principal,
                                                   @Valid @RequestBody CategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(categoryService.create(principal.id(), request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/api/admin/categories/{id}")
    public CategoryResponse update(@AuthenticationPrincipal UserPrincipal principal,
                                   @PathVariable UUID id,
                                   @Valid @RequestBody CategoryRequest request) {
        return categoryService.update(principal.id(), id, request);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/api/admin/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
        categoryService.delete(principal.id(), id);
    }
}
