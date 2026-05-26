import { create } from 'zustand';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { INVENTORY } from '../data/inventory';
import { getStoreInventory, STORE_INVENTORIES } from '../data/storeInventories';

export const MOCK_SHOPS = [
  { id: '1', name: 'Krishna Kirana', distance: '0.8 km', rating: 4.8, status: 'Open' },
  { id: '2', name: 'FreshMart Supermarket', distance: '1.2 km', rating: 4.5, status: 'Open' },
  { id: '3', name: 'Daily Needs', distance: '2.5 km', rating: 4.2, status: 'Closed' },
  { id: '4', name: 'Organic Greens', distance: '3.0 km', rating: 4.9, status: 'Open' },
];

// Helper for fuzzy match
const fuzzyMatch = (str1, str2) => {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  return s1.includes(s2) || s2.includes(s1);
};

const useStore = create((set, get) => ({
  selectedShop: null,
  cartItems: [], 
  // Cart item schema: 
  // { id, item, originalName, requestedQty, availableQty, addedQty, status: 'available'|'limited'|'not_found'|'out_of_stock', confirmed: boolean, pricePerUnit, sourceShop: {id,name}|null }
  
  uploadStatus: 'idle', // 'idle' | 'uploading' | 'parsing' | 'done'
  
  setShop: (shop) => set({ selectedShop: shop }),
  
  addItemToCart: (item, quantity = 1) => set((state) => {
    // Manual add from search/shop
    const existing = state.cartItems.find(i => i.item?.id === item.id);
    const currentAdded = existing ? existing.addedQty : 0;
    
    const desired = currentAdded + quantity;
    const finalQuantity = Math.min(desired, item.stock);
    
    if (existing) {
      return {
        cartItems: state.cartItems.map(i => 
          i.item?.id === item.id 
            ? { ...i, addedQty: finalQuantity, requestedQty: finalQuantity, confirmed: true, status: 'available' }
            : i
        )
      };
    }
    
    return {
      cartItems: [...state.cartItems, { 
        id: 'cart-' + Date.now() + Math.random(),
        item,
        originalName: item.name,
        requestedQty: finalQuantity,
        availableQty: item.stock,
        addedQty: finalQuantity,
        pricePerUnit: item.pricePerUnit,
        status: finalQuantity > 0 ? 'available' : 'out_of_stock',
        confirmed: true
      }]
    };
  }),

  // Specifically for the Cart component to resolve "Needs Confirmation"
  confirmCartItem: (cartItemId, newAddedQty) => set((state) => ({
    cartItems: state.cartItems.map(i => {
      if (i.id === cartItemId) {
        return { ...i, addedQty: newAddedQty, confirmed: true, status: 'available' };
      }
      return i;
    })
  })),

  // Called from Cart or ItemCard directly
  updateCartItemQuantity: (cartItemId, addedQty) => set((state) => ({
    cartItems: addedQty > 0 
      ? state.cartItems.map(i => i.id === cartItemId ? { ...i, addedQty } : i)
      : state.cartItems.filter(i => i.id !== cartItemId)
  })),
  
  removeCartItem: (cartItemId) => set((state) => ({
    cartItems: state.cartItems.filter(i => i.id !== cartItemId)
  })),

  // Remove all items with status 'not_found'
  removeAllNotFound: () => set((state) => ({
    cartItems: state.cartItems.filter(i => i.status !== 'not_found')
  })),

  // Clear entire cart (after successful checkout)
  clearCart: () => set({ cartItems: [] }),

  // Check availability of not_found items at another store
  checkOtherStores: (shopId) => {
    const state = get();
    const notFoundItems = state.cartItems.filter(i => i.status === 'not_found');
    const storeInventory = getStoreInventory(shopId);

    const found = [];
    const stillMissing = [];

    notFoundItems.forEach(cartItem => {
      const name = cartItem.originalName;
      let matchedItem = null;

      // 1. Exact name match
      matchedItem = storeInventory.find(i => i.name.toLowerCase() === name.toLowerCase());

      // 2. Exact tag match
      if (!matchedItem) {
        matchedItem = storeInventory.find(i => i.tags && i.tags.some(t => t.toLowerCase() === name.toLowerCase()));
      }

      // 3. Fuzzy match
      if (!matchedItem) {
        matchedItem = storeInventory.find(i =>
          fuzzyMatch(i.name, name) || (i.tags && i.tags.some(t => fuzzyMatch(t, name)))
        );
      }

      if (matchedItem && matchedItem.stock > 0) {
        found.push({
          ...cartItem,
          matchedItem,
          availableQty: matchedItem.stock,
          pricePerUnit: matchedItem.pricePerUnit,
        });
      } else {
        stillMissing.push(cartItem);
      }
    });

    return { found, stillMissing };
  },

  // Add items found at another store into the cart (replacing not_found entries)
  addFoundItemsFromStore: (foundItems, shop) => set((state) => {
    const foundOriginalNames = new Set(foundItems.map(f => f.originalName.toLowerCase()));

    // Remove the old not_found entries for these items
    const filtered = state.cartItems.filter(
      i => !(i.status === 'not_found' && foundOriginalNames.has(i.originalName.toLowerCase()))
    );

    // Add the new resolved items
    const newItems = foundItems.map(f => ({
      id: 'cart-' + Math.random().toString(36).substr(2, 9),
      item: f.matchedItem,
      originalName: f.originalName,
      requestedQty: f.requestedQty,
      availableQty: f.matchedItem.stock,
      addedQty: Math.min(f.requestedQty, f.matchedItem.stock),
      pricePerUnit: f.matchedItem.pricePerUnit,
      status: f.requestedQty > f.matchedItem.stock ? 'limited' : 'available',
      confirmed: f.requestedQty <= f.matchedItem.stock,
      sourceShop: { id: shop.id, name: shop.name },
    }));

    return { cartItems: [...filtered, ...newItems] };
  }),
  
  processUpload: async (file) => {
    set({ uploadStatus: 'uploading' });
    
    try {
      const apiKey = 'AIzaSyAsweUlFFSMcuTrNLPY7NlfV6fXPQuCbLM';
      if (!apiKey) {
        console.error("Gemini API key is not set");
        alert("Please set API key.");
        set({ uploadStatus: 'idle' });
        return false;
      }
      
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

      const base64Data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = error => reject(error);
      });

      const imagePart = {
        inlineData: { data: base64Data, mimeType: file.type }
      };

      set({ uploadStatus: 'parsing' });

      const prompt = `You are an OCR and list parsing assistant. Read the handwritten list or receipt.
Extract the grocery items. Guess the missing quantities (default to 1). 
CRITICAL RULES FOR QUANTITY: 
1. The 'quantity' MUST represent the number of items/packages to buy.
2. If an item specifies a size/volume (e.g., 500ml, 250g) but no item count, do NOT use the size as the quantity. Set quantity to 1. Example: "Moisturiser 500ml" -> quantity: 1, unit: "ml".
Return exactly a simple JSON array: [{ "name": "string", "quantity": number, "unit": "string" }]
No markdown, just JSON text.`;

      const result = await model.generateContent([prompt, imagePart]);
      const responseText = result.response.text();
      
      let parsedItems = [];
      try {
        const cleanJson = responseText.replace(/```json/gi, '').replace(/```/gi, '').trim();
        parsedItems = JSON.parse(cleanJson);
      } catch (e) {
        console.error('Failed to parse Gemini response:', responseText, e);
      }

      set({ uploadStatus: 'done' });

      // Match engine — use the current store's inventory, not the master
      const currentShopId = get().selectedShop?.id || '1';
      const storeInv = getStoreInventory(currentShopId);

      const newCartItems = parsedItems.map(p => {
        let matchedItem = null;
        
        // 1. Exact Name match
        matchedItem = storeInv.find(i => i.name.toLowerCase() === p.name.toLowerCase());
        
        // 2. Exact Tag match
        if (!matchedItem) {
          matchedItem = storeInv.find(i => i.tags && i.tags.some(t => t.toLowerCase() === p.name.toLowerCase()));
        }

        // 3. Fuzzy match (name includes or is included)
        if (!matchedItem) {
          matchedItem = storeInv.find(i => fuzzyMatch(i.name, p.name) || (i.tags && i.tags.some(t => fuzzyMatch(t, p.name))));
        }

        const id = 'cart-' + Math.random().toString(36).substr(2, 9);
        const reqQty = p.quantity || 1;

        if (!matchedItem) {
          return {
            id,
            item: null,
            originalName: p.name,
            requestedQty: reqQty,
            availableQty: 0,
            addedQty: 0,
            pricePerUnit: 0,
            status: 'not_found',
            confirmed: false
          };
        }

        const availQty = matchedItem.stock;
        
        // Stock Validation
        if (availQty === 0) {
          return {
            id,
            item: matchedItem,
            originalName: p.name,
            requestedQty: reqQty,
            availableQty: 0,
            addedQty: 0,
            pricePerUnit: matchedItem.pricePerUnit,
            status: 'out_of_stock',
            confirmed: false
          };
        } else if (reqQty > availQty) {
          // Limited
          return {
            id,
            item: matchedItem,
            originalName: p.name,
            requestedQty: reqQty,
            // Auto fill available initially as requested, let user confirm!
            availableQty: availQty,
            addedQty: availQty, 
            pricePerUnit: matchedItem.pricePerUnit,
            status: 'limited',
            confirmed: false
          };
        } else {
          // Available
          return {
            id,
            item: matchedItem,
            originalName: p.name,
            requestedQty: reqQty,
            availableQty: availQty,
            addedQty: reqQty,
            pricePerUnit: matchedItem.pricePerUnit,
            status: 'available',
            confirmed: true
          };
        }
      });

      // append to cart
      set((state) => ({ cartItems: [...state.cartItems, ...newCartItems] }));

      setTimeout(() => set({ uploadStatus: 'idle' }), 1500);
      return true;

    } catch (error) {
      console.error("Error processing LLM upload:", error);
      
      if (error?.message?.includes('503') || error?.message?.includes('high demand')) {
        alert("Our AI service is currently experiencing high demand. Please try again in a few moments!");
      } else {
        alert("There was an issue processing your list. Please try again.");
      }
      
      set({ uploadStatus: 'idle' });
      return false;
    }
  },

  cartTotal: () => {
    return get().cartItems.reduce((total, i) => total + (i.pricePerUnit * i.addedQty), 0);
  }
}));

export default useStore;
