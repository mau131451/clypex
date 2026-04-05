(function () {
      const STORAGE_KEY = 'clypex_products_v1';
      const MAX_IMAGES = 10;
      const VISIBILITY_LABELS = {
        public: 'Public',
        unlisted: 'Unlisted',
        private: 'Private'
      };

      const listView = document.getElementById('products-list-view');
      const editorView = document.getElementById('product-editor-view');
      const tableBody = document.getElementById('products-table-body');
      const emptyState = document.getElementById('products-empty-state');
      const showingText = document.getElementById('products-showing-text');
      const pageCount = document.getElementById('products-page-count');
      const modal = document.getElementById('create-product-modal');
      const createNameInput = document.getElementById('create-product-name');
      const createPriceInput = document.getElementById('create-product-price');
      const createNameError = document.getElementById('create-name-error');
      const createPriceError = document.getElementById('create-price-error');
      const searchInput = document.getElementById('products-search');
      const filterTabs = Array.from(document.querySelectorAll('#products-filter-tabs .ftab'));
      const editorTabs = Array.from(document.querySelectorAll('.editor-tab'));
      const generalPanel = document.getElementById('editor-general-panel');
      const imagesPanel = document.getElementById('editor-images-panel');
      const nameField = document.getElementById('edit-product-name');
      const priceField = document.getElementById('edit-product-price');
      const descriptionField = document.getElementById('edit-product-description');
      const metadataField = document.getElementById('edit-product-metadata');
      const bestSellerField = document.getElementById('edit-product-best-seller');
      const metadataPreview = document.getElementById('metadata-preview');
      const breadcrumbName = document.getElementById('editor-breadcrumb-name');
      const editorProductTitle = document.getElementById('editor-product-title');
      const editorStatusNote = document.getElementById('editor-status-note');
      const statusVisibility = document.getElementById('status-visibility');
      const statusImages = document.getElementById('status-images');
      const statusStock = document.getElementById('status-stock');
      const imagesCounter = document.getElementById('images-counter');
      const dropzone = document.getElementById('product-dropzone');
      const imageInput = document.getElementById('product-image-input');
      const imagesGrid = document.getElementById('images-grid');
      const dynamicPanel = document.getElementById('editor-dynamic-panel');
      const saveDock = document.getElementById('save-dock');
      const saveDockBtn = document.getElementById('save-dock-btn');
      const discardChangesBtn = document.getElementById('discard-changes-btn');

      let products = loadProducts();
      let activeFilter = 'all';
      let searchQuery = '';
      let currentEditorId = null;
      let currentEditorTab = 'general';
      let editorSnapshot = '';
      let isDirty = false;
      let statusFlashTimeout = null;
      let openDropdown = null;

      function loadProducts() {
        try {
          const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
          return Array.isArray(parsed) ? parsed.map(withDefaults) : [];
        } catch (error) {
          return [];
        }
      }

      function saveProducts() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
      }

      function formatPrice(value) {
        const number = Number(value || 0);
        return '$' + number.toFixed(2);
      }

      function sanitizeText(value) {
        return String(value || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function createSlug(name) {
        return String(name || '')
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'product';
      }

      function createSigningSecret() {
        return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
      }

      function withDefaults(product) {
        const baseVariantPrice = Number(product.price || 0);
        const firstVariant = (product.variants && product.variants[0]) || {};
        return {
          ...product,
          variants: (product.variants && product.variants.length ? product.variants : [{
            id: `var_${product.id}`,
            name: firstVariant.name || 'Default',
            price: Number.isFinite(Number(firstVariant.price)) ? Number(firstVariant.price) : baseVariantPrice,
            stockMode: firstVariant.stockMode || 'calculated',
            stockQuantity: Number.isFinite(Number(firstVariant.stockQuantity)) ? Number(firstVariant.stockQuantity) : 0,
            minimumQuantity: Number.isFinite(Number(firstVariant.minimumQuantity)) ? Number(firstVariant.minimumQuantity) : 1,
            maximumQuantity: Number.isFinite(Number(firstVariant.maximumQuantity)) ? Number(firstVariant.maximumQuantity) : -1,
            images: Array.isArray(firstVariant.images) ? firstVariant.images : [],
            discounts: Array.isArray(firstVariant.discounts) ? firstVariant.discounts : [],
            delivery: {
              selectedMethods: ['license_keys'],
              licenseKeys: [],
              licenseKeysBulk: '',
              licenseKeysMode: 'single',
              instructions: '',
              dynamicUrl: 'https://komerza.com',
              signingSecret: createSigningSecret(),
              files: [],
              customFields: [],
              ...(firstVariant.delivery || {})
            }
          }]).map((variant, index) => ({
            id: variant.id || `var_${product.id}_${index + 1}`,
            name: variant.name || (index === 0 ? 'Default' : `Variant ${index + 1}`),
            price: Number.isFinite(Number(variant.price)) ? Number(variant.price) : baseVariantPrice,
            stockMode: variant.stockMode || 'calculated',
            stockQuantity: Number.isFinite(Number(variant.stockQuantity)) ? Number(variant.stockQuantity) : 0,
            minimumQuantity: Number.isFinite(Number(variant.minimumQuantity)) ? Number(variant.minimumQuantity) : 1,
            maximumQuantity: Number.isFinite(Number(variant.maximumQuantity)) ? Number(variant.maximumQuantity) : -1,
            images: Array.isArray(variant.images) ? variant.images : [],
            discounts: Array.isArray(variant.discounts) ? variant.discounts : [],
            delivery: {
              selectedMethods: ['license_keys'],
              licenseKeys: [],
              licenseKeysBulk: '',
              licenseKeysMode: 'single',
              instructions: '',
              dynamicUrl: 'https://komerza.com',
              signingSecret: createSigningSecret(),
              files: [],
              customFields: [],
              ...(variant.delivery || {})
            }
          })),
          payment: {
            blockedMethods: Array.isArray(product.payment && product.payment.blockedMethods) ? product.payment.blockedMethods : [],
            customerBalanceFee: Number.isFinite(Number(product.payment && product.payment.customerBalanceFee)) ? Number(product.payment.customerBalanceFee) : 0
          },
          affiliate: {
            mode: (product.affiliate && product.affiliate.mode) || 'default',
            customDiscount: Number.isFinite(Number(product.affiliate && product.affiliate.customDiscount)) ? Number(product.affiliate.customDiscount) : 0
          },
          security: {
            blockVpn: Boolean(product.security && product.security.blockVpn)
          },
          discord: {
            connected: Boolean(product.discord && product.discord.connected)
          }
        };
      }

      function serializeEditorState(product) {
        return JSON.stringify(withDefaults(product));
      }

      function markDirtyState(force) {
        const product = getCurrentProduct();
        if (!product) return;
        const nextDirty = typeof force === 'boolean' ? force : serializeEditorState(product) !== editorSnapshot;
        isDirty = nextDirty;
        editorStatusNote.textContent = nextDirty ? 'Unsaved changes' : 'All changes saved';
        editorStatusNote.classList.toggle('dirty', nextDirty);
        saveDock.classList.toggle('show', nextDirty);
      }

      function flashSavedState() {
        editorStatusNote.classList.remove('saved-flash');
        void editorStatusNote.offsetWidth;
        editorStatusNote.classList.add('saved-flash');
        clearTimeout(statusFlashTimeout);
        statusFlashTimeout = setTimeout(() => editorStatusNote.classList.remove('saved-flash'), 1600);
      }

      function currentVariant() {
        const product = getCurrentProduct();
        return product && product.variants ? product.variants[0] : null;
      }

      function getProduct(id) {
        return products.find(product => product.id === id) || null;
      }

      function getFilteredProducts() {
        return products.filter(product => {
          const matchesFilter = activeFilter === 'all' ? true : product.visibility === activeFilter;
          const query = searchQuery.trim().toLowerCase();
          const matchesSearch = !query || product.name.toLowerCase().includes(query) || product.id.toLowerCase().includes(query);
          return matchesFilter && matchesSearch;
        });
      }

      function getVisibilityBadgeClass(visibility) {
        if (visibility === 'public') return 'badge-green';
        if (visibility === 'unlisted') return 'badge-yellow';
        return 'badge-gray';
      }

      function updateFilterCounts() {
        const counts = {
          all: products.length,
          public: products.filter(product => product.visibility === 'public').length,
          unlisted: products.filter(product => product.visibility === 'unlisted').length,
          private: products.filter(product => product.visibility === 'private').length
        };

        filterTabs.forEach(tab => {
          const filter = tab.dataset.filter;
          const countEl = tab.querySelector('.ftab-cnt');
          if (countEl) countEl.textContent = counts[filter] || 0;
        });
      }

      function productRowTemplate(product) {
        const primaryImage = product.images && product.images.length ? product.images[0].data : '';
        const descriptionText = product.bestSeller ? 'Best Seller' : (product.description ? product.description.slice(0, 42) : product.id);
        return `
          <div class="product-row">
            <div class="product-name-cell">
              <div class="product-thumb">
                ${primaryImage ? `<img src="${primaryImage}" alt="${sanitizeText(product.name)}"/>` : `
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M9 2.25L14.25 5.25V12.75L9 15.75L3.75 12.75V5.25L9 2.25Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
                    <path d="M3.75 5.25L9 8.25L14.25 5.25M9 8.25V15.75" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
                  </svg>`}
              </div>
              <div class="product-name-meta">
                <div class="product-name">${sanitizeText(product.name)}</div>
                <div class="product-subline">${sanitizeText(descriptionText)}</div>
              </div>
            </div>
            <div class="product-price">${formatPrice(product.price)}</div>
            <div>${product.stock || 0}</div>
            <div><span class="badge ${getVisibilityBadgeClass(product.visibility)}">${VISIBILITY_LABELS[product.visibility]}</span></div>
            <div class="row-actions">
              <button class="icon-btn" type="button" data-action="edit" data-id="${product.id}" aria-label="Edit product">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M8.75 2.25L11.75 5.25M2.5 11.5L5.04 10.99C5.34 10.93 5.61 10.78 5.82 10.57L11.01 5.38C11.59 4.8 11.59 3.86 11.01 3.28L10.72 2.99C10.14 2.41 9.2 2.41 8.62 2.99L3.43 8.18C3.22 8.39 3.07 8.66 3.01 8.96L2.5 11.5Z" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
              <button class="icon-btn danger" type="button" data-action="delete" data-id="${product.id}" aria-label="Delete product">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2.5 3.5H11.5M5.25 2.25H8.75M5 5.5V10M7 5.5V10M9 5.5V10M3.5 3.5L4 11C4.04 11.69 4.61 12.25 5.3 12.25H8.7C9.39 12.25 9.96 11.69 10 11L10.5 3.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
            </div>
          </div>
        `;
      }

      function renderProducts() {
        updateFilterCounts();
        const visibleProducts = getFilteredProducts();

        tableBody.innerHTML = visibleProducts.map(productRowTemplate).join('');
        emptyState.classList.toggle('hidden', visibleProducts.length > 0);
        showingText.textContent = `Showing ${visibleProducts.length} of ${products.length}`;
        pageCount.textContent = `${visibleProducts.length ? 1 : 0} of ${visibleProducts.length ? 1 : 0}`;
      }
      function openCreateModal() {
        modal.classList.remove('hidden');
        createNameInput.value = '';
        createPriceInput.value = '';
        createNameError.classList.add('hidden');
        createPriceError.classList.add('hidden');
        setTimeout(() => createNameInput.focus(), 0);
      }

      function closeCreateModal() {
        modal.classList.add('hidden');
      }

      function validateCreateForm() {
        const name = createNameInput.value.trim();
        const price = Number(createPriceInput.value);
        const validName = Boolean(name);
        const validPrice = Number.isFinite(price) && price >= 0;

        createNameError.classList.toggle('hidden', validName);
        createPriceError.classList.toggle('hidden', validPrice);
        return validName && validPrice;
      }

      function createProduct() {
        if (!validateCreateForm()) return;

        const name = createNameInput.value.trim();
        const price = Number(createPriceInput.value);
        const timestamp = Date.now();
        const product = withDefaults({
          id: `prod_${timestamp}`,
          name,
          price,
          description: '',
          metadata: '',
          visibility: 'public',
          bestSeller: false,
          stock: 0,
          slug: createSlug(name),
          images: [],
          createdAt: timestamp,
          updatedAt: timestamp
        });

        products.unshift(product);
        saveProducts();
        renderProducts();
        closeCreateModal();
        openEditor(product.id);
      }

      function setActiveFilter(filter) {
        activeFilter = filter;
        filterTabs.forEach(tab => tab.classList.toggle('active', tab.dataset.filter === filter));
        renderProducts();
      }

      function openListView() {
        currentEditorId = null;
        listView.classList.remove('hidden');
        editorView.classList.add('hidden');
        renderProducts();
      }

      function openEditor(id) {
        const product = getProduct(id);
        if (!product) return;

        currentEditorId = id;
        listView.classList.add('hidden');
        editorView.classList.remove('hidden');
        setEditorTab('general');
        populateEditor(product);
      }

      function populateEditor(product) {
        const normalized = withDefaults(product);
        Object.assign(product, normalized);
        breadcrumbName.textContent = product.name;
        editorProductTitle.textContent = product.name;
        nameField.value = product.name;
        priceField.value = Number(product.price).toFixed(2);
        descriptionField.value = product.description || '';
        metadataField.value = product.metadata || '';
        bestSellerField.checked = Boolean(product.bestSeller);
        metadataPreview.textContent = product.metadata ? 'Metadata configured' : 'No metadata set';

        document.querySelectorAll('input[name="product-visibility"]').forEach(input => {
          input.checked = input.value === product.visibility;
        });
        updateVisibilityCards();
        updateStatusCard(product);
        renderImages(product);
        editorSnapshot = serializeEditorState(product);
        markDirtyState(false);
      }

      function updateVisibilityCards() {
        const selected = document.querySelector('input[name="product-visibility"]:checked');
        document.querySelectorAll('.visibility-option').forEach(option => {
          option.classList.toggle('active', option.dataset.visibilityOption === (selected && selected.value));
        });
      }

      function updateStatusCard(product) {
        const latest = product || getCurrentProduct();
        if (!latest) return;
        const variant = latest.variants && latest.variants[0];
        const totalStock = latest.variants ? latest.variants.reduce((sum, item) => sum + Number(item.stockQuantity || 0), 0) : (latest.stock || 0);
        statusVisibility.textContent = VISIBILITY_LABELS[latest.visibility];
        statusImages.textContent = `${latest.images.length} image${latest.images.length === 1 ? '' : 's'}`;
        statusStock.textContent = totalStock;
        document.querySelector('.status-row:nth-child(3) strong').textContent = `${latest.variants.length} variant${latest.variants.length === 1 ? '' : 's'}`;
        breadcrumbName.textContent = latest.name;
        editorProductTitle.textContent = latest.name;
        if (variant) {
          latest.stock = totalStock;
        }
      }

      function getCurrentProduct() {
        return currentEditorId ? getProduct(currentEditorId) : null;
      }

      function saveCurrentProduct(showAlert) {
        const product = getCurrentProduct();
        if (!product) return;
        const variant = currentVariant();

        const name = nameField.value.trim();
        const price = Number(priceField.value);
        if (!name) {
          alert('Product Name is required.');
          nameField.focus();
          return;
        }
        if (!Number.isFinite(price) || price < 0) {
          alert('Please enter a valid price.');
          priceField.focus();
          return;
        }

        const visibilityInput = document.querySelector('input[name="product-visibility"]:checked');
        product.name = name;
        product.price = price;
        product.description = descriptionField.value.trim();
        product.metadata = metadataField.value.trim();
        product.visibility = visibilityInput ? visibilityInput.value : 'public';
        product.bestSeller = bestSellerField.checked;
        product.slug = createSlug(name);
        if (variant) {
          variant.name = variant.name || 'Default';
          if (!Number.isFinite(Number(variant.price))) variant.price = price;
        }
        product.updatedAt = Date.now();

        metadataPreview.textContent = product.metadata ? 'Metadata configured' : 'No metadata set';

        saveProducts();
        updateStatusCard(product);
        renderProducts();
        editorSnapshot = serializeEditorState(product);
        markDirtyState(false);
        flashSavedState();
        if (showAlert) return;
      }

      function deleteProduct(id) {
        const product = getProduct(id);
        if (!product) return;
        const confirmed = confirm(`Delete "${product.name}"?`);
        if (!confirmed) return;

        products = products.filter(item => item.id !== id);
        saveProducts();
        if (currentEditorId === id) {
          openListView();
        } else {
          renderProducts();
        }
      }

      function duplicateCurrentProduct() {
        const product = getCurrentProduct();
        if (!product) return;
        const timestamp = Date.now();
        const clone = {
          ...product,
          id: `prod_${timestamp}`,
          name: `${product.name} Copy`,
          slug: createSlug(`${product.name}-copy`),
          images: product.images.map(image => ({ ...image })),
          createdAt: timestamp,
          updatedAt: timestamp
        };
        products.unshift(clone);
        saveProducts();
        openEditor(clone.id);
        renderProducts();
      }

      function getEmbedCode(product) {
        return `<div class="clypex-embed" data-product-id="${product.id}"></div>`;
      }

      async function copyText(text, successMessage) {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
          } else {
            const helper = document.createElement('textarea');
            helper.value = text;
            document.body.appendChild(helper);
            helper.select();
            document.execCommand('copy');
            helper.remove();
          }
          alert(successMessage);
        } catch (error) {
          alert('Copy failed.');
        }
      }

      function setEditorTab(tab) {
        currentEditorTab = tab;
        editorTabs.forEach(item => item.classList.toggle('active', item.dataset.editorTab === currentEditorTab));
        generalPanel.classList.toggle('hidden', currentEditorTab !== 'general');
        imagesPanel.classList.toggle('hidden', currentEditorTab !== 'images');
        dynamicPanel.classList.toggle('hidden', currentEditorTab === 'general' || currentEditorTab === 'images');
        if (!dynamicPanel.classList.contains('hidden')) renderDynamicPanel();
      }

      function renderDynamicPanel() {
        const product = getCurrentProduct();
        const variant = currentVariant();
        if (!product || !variant) return;

        const templates = {
          variants: renderVariantsTab(product),
          delivery: renderDeliveryTab(product, variant),
          payment: renderPaymentTab(product),
          affiliate: renderAffiliateTab(product),
          security: renderSecurityTab(product),
          discord: renderDiscordTab(product)
        };

        dynamicPanel.innerHTML = `<div class="tab-panel-enter">${templates[currentEditorTab] || ''}</div>`;
      }

      function renderVariantsTab(product) {
        return `
          <div class="form-section">
            <div class="variant-head">
              <div>
                <div class="form-section-title">Product Variants</div>
                <div class="form-section-sub" style="margin-bottom:0">Single variant (displayed as one product)</div>
              </div>
              <button class="btn-secondary" type="button" data-ui-action="add-variant">Add variant</button>
            </div>
            <div class="variants-stack">
              ${product.variants.map((variant, variantIndex) => {
                const discounts = variant.discounts || [];
                const imagesCount = (variant.images || []).length;
                return `<div class="variant-card fade-up">
              <div class="variant-head">
                <div class="variant-name-line">
                  <span class="small-chip">::</span>
                  <span>${sanitizeText(variant.name)}</span>
                  <span class="variant-chip">${variantIndex === 0 ? 'Default' : `Variant ${variantIndex + 1}`}</span>
                </div>
                <button class="icon-btn danger" type="button" data-ui-action="remove-variant" data-variant-index="${variantIndex}">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2.5 3.5H11.5M5.25 2.25H8.75M5 5.5V10M7 5.5V10M9 5.5V10M3.5 3.5L4 11C4.04 11.69 4.61 12.25 5.3 12.25H8.7C9.39 12.25 9.96 11.69 10 11L10.5 3.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </button>
              </div>
              <div class="form-row">
                <div class="form-group" style="margin-bottom:0">
                  <div class="form-label">Variant Name <span class="required">*</span></div>
                  <input class="form-input" data-field="variant-name" data-variant-index="${variantIndex}" value="${sanitizeText(variant.name)}"/>
                </div>
                <div class="form-group" style="margin-bottom:0">
                  <div class="form-label">Cost <span class="required">*</span></div>
                  <input class="form-input" data-field="variant-price" data-variant-index="${variantIndex}" type="number" min="0" step="0.01" value="${variant.price}"/>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group" style="margin-bottom:0">
                  <div class="form-label">Stock Calculation Mode <span class="required">*</span></div>
                  <select class="form-select" data-field="variant-stock-mode" data-variant-index="${variantIndex}">
                    <option value="calculated" ${variant.stockMode === 'calculated' ? 'selected' : ''}>Calculated</option>
                    <option value="manual" ${variant.stockMode === 'manual' ? 'selected' : ''}>Manual</option>
                  </select>
                  <div class="editor-field-note">${variant.stockMode === 'calculated' ? 'Stock is automatically calculated from delivery items' : 'You can manually set available stock for this variant'}</div>
                </div>
                <div class="form-group" style="margin-bottom:0">
                  <div class="form-label">Stock Quantity</div>
                  <input class="form-input" data-field="variant-stock-quantity" data-variant-index="${variantIndex}" type="number" ${variant.stockMode === 'calculated' ? 'disabled' : ''} value="${variant.stockQuantity}"/>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group" style="margin-bottom:0">
                  <div class="form-label">Minimum Quantity <span class="required">*</span></div>
                  <input class="form-input" data-field="variant-min" data-variant-index="${variantIndex}" type="number" value="${variant.minimumQuantity}"/>
                </div>
                <div class="form-group" style="margin-bottom:0">
                  <div class="form-label">Maximum Quantity <span class="required">*</span></div>
                  <input class="form-input" data-field="variant-max" data-variant-index="${variantIndex}" type="number" value="${variant.maximumQuantity}"/>
                </div>
              </div>
              <div class="section-divider"></div>
              <div class="images-header">
                <div>
                  <div class="utility-card-title">Variant Images</div>
                  <div class="form-section-sub" style="margin-bottom:0">${imagesCount} of 5 images</div>
                </div>
                <button class="btn-secondary" type="button" data-ui-action="variant-images-upload">Add Images</button>
              </div>
              <div class="variant-image-drop">No images yet<br/>Add images to showcase your product. The first image will be the primary image.</div>
              <div class="info-callout">
                <div class="info-callout-title">Image Tips</div>
                <ul class="info-list">
                  <li>The first image is your primary image and will be shown in product listings.</li>
                  <li>Drag and drop to reorder images.</li>
                  <li>Click the checkmark to make any image the primary image.</li>
                </ul>
              </div>
              <div class="section-divider"></div>
              <div class="utility-card-title">Volume Discounts</div>
              ${discounts.length ? discounts.map((discount, index) => `
                <div class="discount-row" style="margin-bottom:12px">
                  <div class="form-row" style="margin-bottom:0">
                    <div class="form-group" style="margin-bottom:0">
                      <div class="form-label">Minimum Quantity</div>
                      <input class="form-input" data-field="discount-min" data-index="${index}" data-variant-index="${variantIndex}" type="number" value="${discount.min}"/>
                    </div>
                    <div class="form-group" style="margin-bottom:0">
                      <div class="form-label">Discount %</div>
                      <input class="form-input" data-field="discount-percent" data-index="${index}" data-variant-index="${variantIndex}" type="number" value="${discount.percent}"/>
                    </div>
                  </div>
                </div>`).join('') : `<div class="variant-image-drop">No volume discounts configured<br/><button class="btn-secondary" type="button" data-ui-action="add-discount" data-variant-index="${variantIndex}" style="margin-top:14px">Add Discount Tier</button></div>`}
            </div>`; }).join('')}
            </div>
          </div>`;
      }

      function renderDeliveryTab(product, variant) {
        const delivery = variant.delivery;
        const methods = [
          ['license_keys', 'License Keys', 'Software licenses, activation keys, or serial numbers'],
          ['file_downloads', 'File Downloads', 'Digital files, documents, or software downloads'],
          ['delivery_instructions', 'Delivery Instructions', 'Custom instructions, redemption steps, or receipt messages'],
          ['dynamic', 'Dynamic', 'Get the delivery item from your own website'],
          ['custom_fields', 'Custom Fields', 'Make customers enter custom information in the checkout form']
        ];
        const selected = delivery.selectedMethods || [];
        return `
          <div class="form-section">
            <div class="delivery-head">
              <div>
                <div class="form-section-title">Delivery Items - ${sanitizeText(variant.name)}</div>
                <div class="form-section-sub" style="margin-bottom:0">Select delivery methods and manage what customers receive</div>
              </div>
              <div class="small-chip">Stock: ${variant.stockQuantity}</div>
            </div>
            <div class="form-label">Delivery Methods <span style="color:#7f9db8;font-weight:400">(Select one or more)</span></div>
            <div class="method-grid">
              ${methods.map(([key, title, sub]) => `
                <label class="method-card ${selected.includes(key) ? 'active' : ''}">
                  <div class="method-card-check">${selected.includes(key) ? 'âœ“' : ''}</div>
                  <div>
                    <div class="method-card-title">${title}</div>
                    <div class="method-card-sub">${sub}</div>
                  </div>
                  <input type="checkbox" class="hidden" data-method="${key}" ${selected.includes(key) ? 'checked' : ''}/>
                </label>`).join('')}
            </div>
            ${selected.length > 1 ? `<div class="notice-banner">Multiple delivery methods selected: ${selected.map(item => methods.find(method => method[0] === item)[1]).join(', ')}<br/>Customers will receive all selected delivery methods for this variant.</div>` : ''}
            ${selected.includes('delivery_instructions') ? `<div class="delivery-method-panel"><div class="utility-card-title">Delivery Instructions</div><textarea class="form-textarea" data-field="delivery-instructions" placeholder="Enter custom delivery instructions for customers">${sanitizeText(delivery.instructions || '')}</textarea><div class="editor-field-note">These instructions will be shown to customers after purchase.</div></div>` : ''}
            ${selected.includes('dynamic') ? `<div class="delivery-method-panel"><div class="utility-card-title">Dynamic</div><div class="form-group"><div class="form-label">Signing Secret</div><div class="input-with-btn"><input class="form-input" value="${sanitizeText(delivery.signingSecret)}" readonly/><button class="copy-btn" type="button" data-ui-action="copy-signing-secret">Copy</button></div></div><div class="form-group"><div class="form-label">Dynamic URL</div><input class="form-input" data-field="dynamic-url" value="${sanitizeText(delivery.dynamicUrl)}"/></div><div class="notice-banner">Dynamic delivery lets your own server return the item after a purchase is placed.</div></div>` : ''}
            ${selected.includes('file_downloads') ? `<div class="delivery-method-panel"><div class="utility-card-title">File Downloads (${delivery.files.length} files)</div><div class="variant-image-drop">Drop files here or click to browse<br/>Upload multiple files for this variant</div></div>` : ''}
            ${selected.includes('license_keys') ? `<div class="delivery-method-panel"><div class="delivery-head"><div class="utility-card-title">License Keys (${delivery.licenseKeys.length} items)</div><div class="toolbar-inline"><button class="compact-btn" type="button" data-ui-action="toggle-license-mode">${delivery.licenseKeysMode === 'bulk' ? 'Single Add Mode' : 'Bulk Edit Mode'}</button><button class="compact-btn danger" type="button" data-ui-action="clear-license-keys">Clear</button></div></div>${delivery.licenseKeysMode === 'bulk' ? `<div class="notice-banner">Edit keys directly, one per line. Changes are applied when you click "Apply Changes".</div><textarea class="form-textarea keys-editor" data-field="license-keys-bulk" placeholder="Enter license keys, one per line...">${sanitizeText(delivery.licenseKeysBulk || delivery.licenseKeys.join('\n'))}</textarea><div class="toolbar-inline" style="justify-content:flex-end;margin-top:12px"><button class="compact-btn" type="button" data-ui-action="cancel-license-bulk">Cancel</button><button class="compact-btn primary" type="button" data-ui-action="apply-license-bulk">Apply Changes</button></div>` : `<div class="variant-image-drop">No license keys added yet<br/>Add items using the form below or bulk add feature</div><div class="toolbar-inline" style="margin-top:16px"><input class="form-input" data-field="license-key-input" placeholder="Enter license key (e.g., ABC123-DEF456-GHI789)"/><button class="compact-btn primary" type="button" data-ui-action="add-license-key">Add</button></div>`}</div>` : ''}
            ${selected.includes('custom_fields') ? `<div class="delivery-method-panel"><div class="delivery-head"><div class="utility-card-title">Custom Fields</div><button class="compact-btn primary" type="button" data-ui-action="add-custom-field">Add Field</button></div>${delivery.customFields.length ? delivery.customFields.map((field, index) => `<div class="custom-field-row" style="margin-bottom:12px"><div class="form-row" style="margin-bottom:0"><div class="form-group" style="margin-bottom:0"><div class="form-label">Field Label</div><input class="form-input" data-field="custom-field-label" data-index="${index}" value="${sanitizeText(field.label)}"/></div><div class="form-group" style="margin-bottom:0"><div class="form-label">Placeholder</div><input class="form-input" data-field="custom-field-placeholder" data-index="${index}" value="${sanitizeText(field.placeholder)}"/></div></div></div>`).join('') : `<div class="variant-image-drop">No custom fields<br/>Add custom fields to collect additional information from customers</div>`}</div>` : ''}
            <div class="warning-banner">No Stock Available<br/>This variant has no delivery items. Customers will not be able to purchase it until you add some.</div>
          </div>`;
      }

      function renderPaymentTab(product) {
        const blocked = product.payment.blockedMethods || [];
        const open = openDropdown === 'payment-methods';
        return `
          <div class="form-section">
            <div class="form-section-title">Payment Settings</div>
            <div class="utility-card-sub">Blocked Payment Methods</div>
            <div class="dropdown-shell">
              <button class="dropdown-toggle" type="button" data-ui-action="toggle-payment-dropdown">Pick a payment method to block <span>${open ? 'â–´' : 'â–¾'}</span></button>
              ${open ? `<div class="dropdown-panel"><input class="form-input" placeholder="Search for a payment method..." style="margin-bottom:10px"/><div class="dropdown-list"><div class="dropdown-option ${blocked.includes('customer_balance') ? 'active' : ''}" data-ui-action="toggle-block-payment" data-value="customer_balance">Customer Balance<small>An internal wallet balance for instant, fee-free payments using your platform credits.</small></div></div></div>` : ''}
            </div>
            <div class="section-divider"></div>
            <div class="utility-card-sub">Additional Fees</div>
            <div class="payment-row"><div class="variant-head" style="margin-bottom:0"><div><div class="utility-card-title">Customer Balance</div><div class="method-card-sub">An internal wallet balance for instant, fee-free payments using your platform credits.</div></div><div style="display:flex;align-items:center;gap:8px"><input class="form-input" data-field="customer-balance-fee" style="width:90px" type="number" min="0" value="${product.payment.customerBalanceFee}"/><span>%</span></div></div></div>
          </div>`;
      }

      function renderAffiliateTab(product) {
        const open = openDropdown === 'affiliate-mode';
        const labels = { default: ['Use Store Default', 'Inherit from store affiliate settings'], disable_buyer_discount: ['Disable Buyer Discount', 'Affiliates earn commission, but no buyer discount'], custom: ['Custom Discount', 'Set a specific discount for this product'] };
        const selected = labels[product.affiliate.mode] || labels.default;
        return `
          <div class="form-section">
            <div class="form-section-title">Affiliate Discount Settings</div>
            <div class="form-section-sub">Configure how affiliate discounts apply to this product. Affiliates will still earn their commission regardless of the discount mode.</div>
            <div class="form-label">Discount Mode <span class="required">*</span></div>
            <div class="dropdown-shell">
              <button class="dropdown-toggle" type="button" data-ui-action="toggle-affiliate-dropdown">${selected[0]}<span>${open ? 'â–´' : 'â–¾'}</span></button>
              <div class="editor-field-note" style="margin-bottom:10px">${selected[1]}</div>
              ${open ? `<div class="dropdown-panel"><input class="form-input" placeholder="Search options..." style="margin-bottom:10px"/><div class="dropdown-option ${product.affiliate.mode === 'default' ? 'active' : ''}" data-ui-action="set-affiliate-mode" data-value="default">Use Store Default<small>Inherit from store affiliate settings</small></div><div class="dropdown-option ${product.affiliate.mode === 'disable_buyer_discount' ? 'active' : ''}" data-ui-action="set-affiliate-mode" data-value="disable_buyer_discount">Disable Buyer Discount<small>Affiliates earn commission, but no buyer discount</small></div><div class="dropdown-option ${product.affiliate.mode === 'custom' ? 'active' : ''}" data-ui-action="set-affiliate-mode" data-value="custom">Custom Discount<small>Set a specific discount for this product</small></div></div>` : ''}
            </div>
            ${product.affiliate.mode === 'custom' ? `<div class="form-group" style="margin-top:16px"><div class="form-label">Custom Discount %</div><input class="form-input" data-field="affiliate-custom-discount" type="number" min="0" max="100" value="${product.affiliate.customDiscount}"/></div>` : ''}
          </div>`;
      }

      function renderSecurityTab(product) {
        return `
          <div class="form-section">
            <div class="form-section-title">Security Settings</div>
            <div class="toggle-row" style="margin-top:18px">
              <label class="switch">
                <input data-field="security-block-vpn" type="checkbox" ${product.security.blockVpn ? 'checked' : ''}/>
                <span class="switch-slider"></span>
              </label>
              <div>
                <div class="visibility-title">Block VPN and proxies</div>
                <div class="visibility-sub">Blocks orders originating from detected VPN or proxy IP addresses.</div>
              </div>
            </div>
            <div class="info-callout" style="margin-top:22px">
              <div class="info-callout-title">Want to globally block VPNs and proxies?</div>
              <div class="method-card-sub" style="color:#9ec6ff">You can block VPNs and proxies across your entire store from the Anti-Fraud Settings page.</div>
            </div>
          </div>`;
      }

      function renderDiscordTab() {
        return `
          <div class="form-section" style="min-height:340px;display:flex;align-items:center;justify-content:center">
            <div style="text-align:center;max-width:420px">
              <div class="dropzone-icon" style="margin-bottom:20px">
                <svg width="34" height="34" viewBox="0 0 34 34" fill="none"><path d="M23.8 11.1A14.97 14.97 0 0020 9.9l-.35.7a13.33 13.33 0 00-5.3 0l-.35-.7a14.97 14.97 0 00-3.8 1.2C7.8 14.8 7 18.4 7.3 22l2.6 1.95c2.1-1 3.6-1.65 5-2.15l-.6-1.05c-.55.2-1.1.35-1.65.45.15-.1.3-.2.45-.3 3.2 1.5 6.7 1.5 9.85 0 .15.1.3.2.45.3-.55-.1-1.1-.25-1.65-.45l-.6 1.05c1.4.5 2.9 1.15 5 2.15L26.7 22c.35-3.6-.5-7.2-2.9-10.9ZM13.8 19.8c-.95 0-1.75-.9-1.75-2s.75-2 1.75-2 1.75.9 1.75 2-.75 2-1.75 2Zm6.4 0c-.95 0-1.75-.9-1.75-2s.75-2 1.75-2 1.75.9 1.75 2-.8 2-1.75 2Z" fill="currentColor"/></svg>
              </div>
              <div class="form-section-title" style="font-size:18px">Discord Not Connected</div>
              <div class="form-section-sub" style="max-width:360px;margin:14px auto 24px">Connect your Discord server first to configure roles and settings for this product.</div>
              <button class="btn-primary" type="button" data-ui-action="go-discord-settings">Go to Discord Settings</button>
            </div>
          </div>`;
      }
      function renderImages(product) {
        const images = product.images || [];
        imagesCounter.textContent = `${images.length} of ${MAX_IMAGES} images`;
        statusImages.textContent = `${images.length} image${images.length === 1 ? '' : 's'}`;
        dropzone.classList.toggle('hidden', images.length > 0);
        imagesGrid.classList.toggle('hidden', images.length === 0);

        imagesGrid.innerHTML = images.map((image, index) => `
          <div class="image-card">
            <div class="image-preview">
              <img src="${image.data}" alt="${sanitizeText(image.name || 'Product image')}"/>
            </div>
            <div class="image-meta">
              <div>
                <div class="product-name">${index === 0 ? 'Primary image' : `Image ${index + 1}`}</div>
                <div class="product-subline">${sanitizeText(image.name || 'Uploaded image')}</div>
              </div>
              <div class="image-actions">
                <button class="btn-secondary" type="button" data-image-action="primary" data-image-index="${index}" ${index === 0 ? 'disabled' : ''}>Make Primary</button>
                <button class="btn-secondary" type="button" data-image-action="remove" data-image-index="${index}">Remove</button>
              </div>
            </div>
          </div>
        `).join('');
      }

      function addImages(files) {
        const product = getCurrentProduct();
        if (!product || !files.length) return;

        const remaining = MAX_IMAGES - product.images.length;
        if (remaining <= 0) {
          alert(`You can upload up to ${MAX_IMAGES} images.`);
          return;
        }

        const acceptedFiles = Array.from(files).filter(file => file.type.startsWith('image/')).slice(0, remaining);
        if (!acceptedFiles.length) return;

        Promise.all(acceptedFiles.map(file => {
          return new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = () => resolve({ name: file.name, data: reader.result });
            reader.readAsDataURL(file);
          });
        })).then(imageItems => {
          product.images = product.images.concat(imageItems);
          product.updatedAt = Date.now();
          saveProducts();
          renderImages(product);
          renderProducts();
          markDirtyState();
        });
      }

      function handleImageAction(action, index) {
        const product = getCurrentProduct();
        if (!product) return;
        if (action === 'remove') product.images.splice(index, 1);
        if (action === 'primary' && index > 0) {
          const chosen = product.images.splice(index, 1)[0];
          product.images.unshift(chosen);
        }
        product.updatedAt = Date.now();
        saveProducts();
        renderImages(product);
        renderProducts();
        markDirtyState();
      }

      document.getElementById('top-add-product-btn').addEventListener('click', openCreateModal);
      document.getElementById('empty-add-product-btn').addEventListener('click', openCreateModal);
      document.getElementById('close-create-modal-btn').addEventListener('click', closeCreateModal);
      document.getElementById('cancel-create-btn').addEventListener('click', closeCreateModal);
      document.getElementById('confirm-create-btn').addEventListener('click', createProduct);
      document.getElementById('back-to-products-btn').addEventListener('click', openListView);
      document.getElementById('save-product-btn').addEventListener('click', () => saveCurrentProduct());
      document.getElementById('duplicate-product-btn').addEventListener('click', duplicateCurrentProduct);
      document.getElementById('delete-product-btn').addEventListener('click', () => deleteProduct(currentEditorId));
      saveDockBtn.addEventListener('click', () => saveCurrentProduct());
      discardChangesBtn.addEventListener('click', () => {
        const product = getCurrentProduct();
        if (!product) return;
        const restored = JSON.parse(editorSnapshot || '{}');
        Object.assign(product, withDefaults(restored));
        populateEditor(product);
        if (currentEditorTab !== 'general' && currentEditorTab !== 'images') renderDynamicPanel();
      });
      document.getElementById('copy-id-btn').addEventListener('click', () => {
        const product = getCurrentProduct();
        if (product) copyText(product.id, 'Product ID copied.');
      });
      document.getElementById('embed-top-btn').addEventListener('click', () => {
        const product = getCurrentProduct();
        if (product) copyText(getEmbedCode(product), 'Embed code copied.');
      });
      document.getElementById('embed-side-btn').addEventListener('click', () => {
        const product = getCurrentProduct();
        if (product) copyText(getEmbedCode(product), 'Embed code copied.');
      });
      document.getElementById('add-images-btn').addEventListener('click', () => imageInput.click());
      document.getElementById('upload-images-btn').addEventListener('click', () => imageInput.click());

      createNameInput.addEventListener('input', () => createNameError.classList.add('hidden'));
      createPriceInput.addEventListener('input', () => createPriceError.classList.add('hidden'));
      createNameInput.addEventListener('keydown', event => {
        if (event.key === 'Enter') createProduct();
      });
      createPriceInput.addEventListener('keydown', event => {
        if (event.key === 'Enter') createProduct();
      });

      modal.addEventListener('click', event => {
        if (event.target === modal) closeCreateModal();
      });

      filterTabs.forEach(tab => {
        tab.addEventListener('click', () => setActiveFilter(tab.dataset.filter));
      });

      searchInput.addEventListener('input', event => {
        searchQuery = event.target.value || '';
        renderProducts();
      });

      tableBody.addEventListener('click', event => {
        const button = event.target.closest('button[data-action]');
        if (!button) return;
        const action = button.dataset.action;
        const id = button.dataset.id;
        if (action === 'edit') openEditor(id);
        if (action === 'delete') deleteProduct(id);
      });

      editorTabs.forEach(tab => {
        tab.addEventListener('click', () => setEditorTab(tab.dataset.editorTab));
      });

      document.querySelectorAll('input[name="product-visibility"]').forEach(input => {
        input.addEventListener('change', () => {
          updateVisibilityCards();
          const product = getCurrentProduct();
          if (!product) return;
          product.visibility = input.value;
          saveProducts();
          updateStatusCard(product);
          renderProducts();
        });
      });

      metadataField.addEventListener('input', () => {
        metadataPreview.textContent = metadataField.value.trim() ? 'Metadata configured' : 'No metadata set';
      });

      [nameField, priceField, descriptionField, metadataField, bestSellerField].forEach(field => {
        field.addEventListener('input', () => {
          if (field === nameField) {
            breadcrumbName.textContent = nameField.value.trim() || 'Product';
            editorProductTitle.textContent = nameField.value.trim() || 'Product';
          }
          markDirtyState();
        });
      });

      imageInput.addEventListener('change', event => {
        addImages(event.target.files || []);
        imageInput.value = '';
      });

      imagesGrid.addEventListener('click', event => {
        const button = event.target.closest('button[data-image-action]');
        if (!button) return;
        handleImageAction(button.dataset.imageAction, Number(button.dataset.imageIndex));
        markDirtyState();
      });

      ['dragenter', 'dragover'].forEach(type => {
        dropzone.addEventListener(type, event => {
          event.preventDefault();
          dropzone.classList.add('dragover');
        });
      });

      ['dragleave', 'dragend', 'drop'].forEach(type => {
        dropzone.addEventListener(type, event => {
          event.preventDefault();
          dropzone.classList.remove('dragover');
        });
      });

      dropzone.addEventListener('drop', event => {
        const files = event.dataTransfer ? event.dataTransfer.files : [];
        addImages(files);
        markDirtyState();
      });

      dynamicPanel.addEventListener('input', event => {
        const product = getCurrentProduct();
        if (!product) return;
        const field = event.target.dataset.field;
        const index = Number(event.target.dataset.index);
        const variantIndex = Number(event.target.dataset.variantIndex || 0);
        const variant = product.variants[variantIndex] || currentVariant();
        if (!variant) return;
        if (field === 'variant-name') variant.name = event.target.value;
        if (field === 'variant-price') variant.price = Number(event.target.value || 0);
        if (field === 'variant-stock-mode') { variant.stockMode = event.target.value; renderDynamicPanel(); }
        if (field === 'variant-stock-quantity') variant.stockQuantity = Number(event.target.value || 0);
        if (field === 'variant-min') variant.minimumQuantity = Number(event.target.value || 1);
        if (field === 'variant-max') variant.maximumQuantity = Number(event.target.value || -1);
        if (field === 'delivery-instructions') variant.delivery.instructions = event.target.value;
        if (field === 'dynamic-url') variant.delivery.dynamicUrl = event.target.value;
        if (field === 'license-keys-bulk') variant.delivery.licenseKeysBulk = event.target.value;
        if (field === 'custom-field-label' && variant.delivery.customFields[index]) variant.delivery.customFields[index].label = event.target.value;
        if (field === 'custom-field-placeholder' && variant.delivery.customFields[index]) variant.delivery.customFields[index].placeholder = event.target.value;
        if (field === 'discount-min' && variant.discounts[index]) variant.discounts[index].min = Number(event.target.value || 1);
        if (field === 'discount-percent' && variant.discounts[index]) variant.discounts[index].percent = Number(event.target.value || 0);
        if (field === 'customer-balance-fee') product.payment.customerBalanceFee = Number(event.target.value || 0);
        if (field === 'affiliate-custom-discount') product.affiliate.customDiscount = Number(event.target.value || 0);
        if (field === 'security-block-vpn') product.security.blockVpn = event.target.checked;
        markDirtyState();
        updateStatusCard(product);
      });

      dynamicPanel.addEventListener('click', event => {
        const actionTarget = event.target.closest('[data-ui-action], .method-card');
        const product = getCurrentProduct();
        const variant = currentVariant();
        if (!actionTarget || !product || !variant) return;
        const action = actionTarget.dataset.uiAction;
        const variantIndex = Number(actionTarget.dataset.variantIndex || 0);
        if (!action && actionTarget.classList.contains('method-card')) {
          const input = actionTarget.querySelector('input[data-method]');
          if (input) {
            const method = input.dataset.method;
            const selected = variant.delivery.selectedMethods || [];
            input.checked = !input.checked;
            variant.delivery.selectedMethods = input.checked ? [...new Set([...selected, method])] : selected.filter(item => item !== method);
            renderDynamicPanel();
            markDirtyState();
          }
          return;
        }
        if (action === 'add-variant') {
          product.variants.push(withDefaults({ id: `var_${Date.now()}`, price: product.price, name: `Variant ${product.variants.length + 1}` }).variants[0]);
        }
        if (action === 'remove-variant' && product.variants.length > 1) {
          product.variants.splice(variantIndex, 1);
        }
        if (action === 'add-discount') (product.variants[variantIndex] || variant).discounts.push({ min: 2, percent: 10 });
        if (action === 'toggle-license-mode') variant.delivery.licenseKeysMode = variant.delivery.licenseKeysMode === 'bulk' ? 'single' : 'bulk';
        if (action === 'clear-license-keys') { variant.delivery.licenseKeys = []; variant.delivery.licenseKeysBulk = ''; }
        if (action === 'add-license-key') {
          const input = dynamicPanel.querySelector('[data-field="license-key-input"]');
          if (input && input.value.trim()) { variant.delivery.licenseKeys.push(input.value.trim()); input.value = ''; }
        }
        if (action === 'cancel-license-bulk') variant.delivery.licenseKeysMode = 'single';
        if (action === 'apply-license-bulk') {
          const keys = (variant.delivery.licenseKeysBulk || '').split(/\r?\n/).map(item => item.trim()).filter(Boolean);
          variant.delivery.licenseKeys = keys;
          variant.delivery.licenseKeysMode = 'single';
        }
        if (action === 'add-custom-field') variant.delivery.customFields.push({ label: 'Field Label', placeholder: 'Placeholder' });
        if (action === 'copy-signing-secret') copyText(variant.delivery.signingSecret, 'Signing secret copied.');
        if (action === 'toggle-payment-dropdown') openDropdown = openDropdown === 'payment-methods' ? null : 'payment-methods';
        if (action === 'toggle-block-payment') {
          const value = actionTarget.dataset.value;
          product.payment.blockedMethods = product.payment.blockedMethods.includes(value) ? product.payment.blockedMethods.filter(item => item !== value) : [...product.payment.blockedMethods, value];
          openDropdown = null;
        }
        if (action === 'toggle-affiliate-dropdown') openDropdown = openDropdown === 'affiliate-mode' ? null : 'affiliate-mode';
        if (action === 'set-affiliate-mode') {
          product.affiliate.mode = actionTarget.dataset.value;
          openDropdown = null;
        }
if (action === 'go-discord-settings') location.href = 'discord';
        renderDynamicPanel();
        updateStatusCard(product);
        markDirtyState();
      });

      renderProducts();
      updateVisibilityCards();
    })();
  
