/**
 * PreLaunch Pre-Order Extension
 * Handles variant changes, quantity tracking, and cart form interception.
 */
(function () {
  'use strict';

  const SELECTORS = {
    container: '.prelaunch-preorder',
    form: '[data-prelaunch-form]',
    btn: '[data-prelaunch-btn]',
    btnText: '[data-prelaunch-btn-text]',
    variantInput: '[data-prelaunch-variant-input]',
    spots: '[data-prelaunch-spots]',
  };

  class PreLaunchPreOrder {
    constructor(container) {
      this.container = container;
      this.form = container.querySelector(SELECTORS.form);
      this.btn = container.querySelector(SELECTORS.btn);
      this.btnText = container.querySelector(SELECTORS.btnText);
      this.variantInput = container.querySelector(SELECTORS.variantInput);
      this.spotsEl = container.querySelector(SELECTORS.spots);

      this.productId = container.dataset.productId;
      this.maxQuantity = parseInt(container.dataset.maxQuantity, 10) || 0;
      this.originalBtnText = this.btnText ? this.btnText.textContent : '';
      this.isSubmitting = false;

      this.init();
    }

    init() {
      this.bindFormSubmit();
      this.bindVariantChange();
    }

    /**
     * Intercept the form submission to use the AJAX Cart API.
     * Adds line item properties to mark the item as a pre-order.
     */
    bindFormSubmit() {
      if (!this.form) return;

      this.form.addEventListener('submit', (e) => {
        e.preventDefault();

        if (this.isSubmitting || this.btn.disabled) return;

        this.setLoadingState(true);

        const formData = new FormData(this.form);
        const body = {
          items: [
            {
              id: parseInt(formData.get('id'), 10),
              quantity: parseInt(formData.get('quantity'), 10) || 1,
              properties: {},
            },
          ],
        };

        // Collect all properties from the form
        for (const [key, value] of formData.entries()) {
          if (key.startsWith('properties[')) {
            const propKey = key.replace('properties[', '').replace(']', '');
            body.items[0].properties[propKey] = value;
          }
        }

        fetch('/cart/add.js', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(body),
        })
          .then((response) => {
            if (!response.ok) {
              return response.json().then((data) => {
                throw new Error(data.description || 'Failed to add to cart');
              });
            }
            return response.json();
          })
          .then(() => {
            this.setAddedState();
            this.dispatchCartUpdate();
          })
          .catch((error) => {
            this.setErrorState(error.message);
          })
          .finally(() => {
            this.isSubmitting = false;
          });
      });
    }

    /**
     * Listen for variant change events from the theme.
     * Supports multiple patterns used by Shopify themes.
     */
    bindVariantChange() {
      // Pattern 1: Listen on the section for Shopify's variant change event
      document.addEventListener('variant:change', (e) => {
        this.handleVariantChange(e.detail?.variant);
      });

      // Pattern 2: Dawn and other themes use a custom event on the section
      const section = this.container.closest('[data-section-id], .shopify-section');
      if (section) {
        section.addEventListener('change', (e) => {
          if (
            e.target.matches(
              'select[name="id"], input[name="id"], [data-variant-id]'
            )
          ) {
            const variantId = e.target.value;
            if (variantId && this.variantInput) {
              this.variantInput.value = variantId;
            }
          }
        });
      }

      // Pattern 3: Watch URL for variant parameter changes
      this.observeURLChanges();

      // Pattern 4: MutationObserver for themes that update a hidden input
      this.observeVariantInputChanges();
    }

    /**
     * Observe URL changes for variant ID updates (popstate, pushState).
     */
    observeURLChanges() {
      const updateFromURL = () => {
        const params = new URLSearchParams(window.location.search);
        const variantId = params.get('variant');
        if (variantId && this.variantInput) {
          this.variantInput.value = variantId;
        }
      };

      window.addEventListener('popstate', updateFromURL);

      // Monkey-patch pushState/replaceState to detect SPA navigation
      const originalPushState = history.pushState;
      const originalReplaceState = history.replaceState;

      history.pushState = function () {
        originalPushState.apply(this, arguments);
        updateFromURL();
      };

      history.replaceState = function () {
        originalReplaceState.apply(this, arguments);
        updateFromURL();
      };
    }

    /**
     * Watch for variant input changes via MutationObserver.
     * Some themes dynamically update a select/input for the variant.
     */
    observeVariantInputChanges() {
      const section = this.container.closest('.shopify-section');
      if (!section) return;

      const themeVariantInput = section.querySelector(
        'select[name="id"], input[name="id"]'
      );
      if (!themeVariantInput || themeVariantInput === this.variantInput) return;

      const observer = new MutationObserver(() => {
        const newVariantId = themeVariantInput.value;
        if (newVariantId && this.variantInput) {
          this.variantInput.value = newVariantId;
        }
      });

      observer.observe(themeVariantInput, {
        attributes: true,
        attributeFilter: ['value'],
        childList: true,
      });

      // Also listen for change events
      themeVariantInput.addEventListener('change', () => {
        if (this.variantInput) {
          this.variantInput.value = themeVariantInput.value;
        }
      });
    }

    /**
     * Handle variant change by updating the form's variant ID.
     */
    handleVariantChange(variant) {
      if (!variant || !this.variantInput) return;
      this.variantInput.value = variant.id;

      // Update button disabled state based on availability
      if (this.btn) {
        this.btn.disabled = !variant.available;
      }
    }

    /**
     * Set the button to loading state.
     */
    setLoadingState(loading) {
      this.isSubmitting = loading;
      if (this.btn) {
        this.btn.classList.toggle('prelaunch-btn--loading', loading);
        this.btn.disabled = loading;
        this.btn.setAttribute('aria-busy', loading.toString());
      }
    }

    /**
     * Show success state after adding to cart.
     */
    setAddedState() {
      this.setLoadingState(false);
      if (this.btn) {
        this.btn.classList.add('prelaunch-btn--added');
      }
      if (this.btnText) {
        this.btnText.textContent = this.getTranslation('added_to_cart', 'Added to Cart');
      }

      // Reset after 2 seconds
      setTimeout(() => {
        if (this.btn) {
          this.btn.classList.remove('prelaunch-btn--added');
          this.btn.disabled = false;
        }
        if (this.btnText) {
          this.btnText.textContent = this.originalBtnText;
        }
      }, 2000);
    }

    /**
     * Show error state.
     */
    setErrorState(message) {
      this.setLoadingState(false);
      if (this.btnText) {
        this.btnText.textContent = message || 'Error';
      }

      // Reset after 3 seconds
      setTimeout(() => {
        if (this.btnText) {
          this.btnText.textContent = this.originalBtnText;
        }
      }, 3000);
    }

    /**
     * Dispatch cart update event for themes that listen (drawer cart, etc.)
     */
    dispatchCartUpdate() {
      document.dispatchEvent(
        new CustomEvent('cart:refresh', { bubbles: true })
      );

      // Also trigger Shopify's standard Section Rendering API refresh
      // for themes that use section rendering for the cart drawer/page
      if (window.Shopify && window.Shopify.theme) {
        document.dispatchEvent(
          new CustomEvent('cart:change', {
            bubbles: true,
            detail: { source: 'prelaunch' },
          })
        );
      }

      // Dawn-specific: trigger the cart icon bubble update
      fetch('/cart.js')
        .then((r) => r.json())
        .then((cart) => {
          document.dispatchEvent(
            new CustomEvent('cart:updated', {
              bubbles: true,
              detail: { cart },
            })
          );
        })
        .catch(() => {
          // Silently fail - non-critical
        });
    }

    /**
     * Get translation from the locales object if available.
     */
    getTranslation(key, fallback) {
      // Shopify provides translations via the t filter at render time,
      // so we use data attributes or fallback text for JS-driven states
      return fallback;
    }
  }

  /**
   * Initialize all PreLaunch blocks on the page.
   */
  function initPreLaunch() {
    const containers = document.querySelectorAll(SELECTORS.container);
    containers.forEach((container) => {
      if (!container.dataset.prelaunchInitialized) {
        new PreLaunchPreOrder(container);
        container.dataset.prelaunchInitialized = 'true';
      }
    });
  }

  // Initialize on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPreLaunch);
  } else {
    initPreLaunch();
  }

  // Re-initialize when Shopify sections are loaded/reloaded (Theme Editor)
  document.addEventListener('shopify:section:load', initPreLaunch);
  document.addEventListener('shopify:block:select', initPreLaunch);
})();
