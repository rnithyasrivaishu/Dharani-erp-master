import React, { useState, useEffect } from "react";
import "./color.css";
import headerVideo from "../assets/VID-20260612-WA0011 (1).mp4";
import brandNameLogo from "./images/dharani-herbbals-wordmark.svg";

function Home() {
  const [orderNo, setOrderNo] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [remarks, setRemarks] = useState("");
  const [shippingCharge, setShippingCharge] = useState(0);

  // CUSTOMER
  const [customers, setCustomers] = useState([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");

  // PRODUCTS (FROM API)
  const [products, setProducts] = useState([]);

  // ORDERS LIST (FROM API)
  const [orders, setOrders] = useState([]);

  // ERROR TRACKING
  const [customerError, setCustomerError] = useState(null);
  const [productError, setProductError] = useState(null);

  // LOGS FOR DEBUGGING
  const [logs, setLogs] = useState([]);
  const addLog = (message) => {
    const time = new Date().toLocaleTimeString();
    setLogs((prev) => [`[${time}] ${message}`, ...prev.slice(0, 19)]);
  };

  const [items, setItems] = useState([
    { itemName: "", qty: 1, rate: 0, amount: 0, showDropdown: false },
  ]);

  // FETCH ORDERS LIST
  const fetchOrders = () => {
    addLog("Fetching orders list...");
    fetch(`https://api.codingboss.in/herbal/orders/?_t=${Date.now()}`, {
      headers: {
        "ngrok-skip-browser-warning": "any",
      }
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        let list = [];
        if (data) {
          if (Array.isArray(data)) {
            list = data;
          } else if (data.data && Array.isArray(data.data)) {
            list = data.data;
          } else if (data.id || data.order_id) {
            list = [data];
          }
        }
        // Sort descending by order ID
        list.sort((a, b) => Number(b.order_id || b.id || 0) - Number(a.order_id || a.id || 0));
        setOrders(list);
        addLog(`Loaded ${list.length} orders successfully.`);
      })
      .catch((err) => {
        addLog(`Error loading orders: ${err.message}`);
      });
  };

  // FETCH CUSTOMERS
  useEffect(() => {
    addLog("Fetching customers...");
    fetch(
      "https://api.codingboss.in/herbal/customers/",
      {
        headers: {
          "ngrok-skip-browser-warning": "any",
        },
      }
    )
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setCustomers(list);
        setCustomerError(null);
        addLog(`Loaded ${list.length} customers successfully.`);
      })
      .catch((err) => {
        setCustomerError(err.message || "Failed to fetch customers");
        setCustomers([]);
        addLog(`Error loading customers: ${err.message}`);
      });
  }, []);

  // FETCH PRODUCTS ✅ NEW ADD
  useEffect(() => {
    addLog("Fetching products...");
    fetch(
      "https://api.codingboss.in/herbal/products/",
      {
        headers: {
          "ngrok-skip-browser-warning": "any",
        },
      }
    )
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        console.log("RAW PRODUCT RESPONSE:", data);
        setProductError(null);
        let list = [];
        // SAFE CHECK
        if (Array.isArray(data)) {
          list = data;
        } else if (data?.results) {
          list = data.results; // Django pagination case
        }
        setProducts(list);
        addLog(`Loaded ${list.length} products successfully.`);
      })
      .catch((err) => {
        console.log("PRODUCT FETCH ERROR:", err);
        setProductError(err.message || "Failed to fetch products");
        setProducts([]);
        addLog(`Error loading products: ${err.message}`);
      });
  }, []);

  // INITIAL ORDERS LOAD
  useEffect(() => {
    fetchOrders();
  }, []);

  // ITEM CHANGE
  const handleChange = (index, field, value) => {
    const updated = [...items];
    updated[index][field] = value;

    if (field === "itemName") {
      const product = products.find((p) => p.name === value);
      updated[index].rate = Number(
        product?.customer_price || product?.price || product?.mrp || 0
      );
    }

    const qty = Number(updated[index].qty || 0);
    const rate = Number(updated[index].rate || 0);

    updated[index].amount = qty * rate;

    setItems(updated);
  };

  const addRow = () => {
    setItems([
      ...items,
      { itemName: "", qty: 1, rate: 0, amount: 0, showDropdown: false },
    ]);
  };

  const deleteRow = (index) => {
    setItems(items.filter((_, i) => i !== index));
    addLog(`Deleted item row #${index + 1}`);
  };

  // SAVE ORDER
  const handleSave = () => {
    if (!selectedCustomerId) {
      alert("Please select a customer first.");
      addLog("Save aborted: No customer selected.");
      return;
    }

    const orderItems = items
      .filter((item) => item.itemName.trim() !== "")
      .map((item) => {
        const productObj = products.find((p) => p.name === item.itemName);
        return {
          product: productObj?.id || null,
          quantity: Number(item.qty || 1),
          price: Number(item.rate || 0)
        };
      })
      .filter((item) => item.product !== null);

    if (orderItems.length === 0) {
      alert("Please add at least one valid product.");
      addLog("Save aborted: No products added.");
      return;
    }

    const payload = {
      customer_id: selectedCustomerId,
      shipping_address: shippingAddress,
      total_amount: total,
      items: orderItems
    };

    addLog("Saving order to database...");
    fetch("https://api.codingboss.in/herbal/orders/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "any",
      },
      body: JSON.stringify(payload)
    })
      .then((res) => {
        if (!res.ok) {
          return res.json().then((errData) => {
            throw new Error(errData?.message || `HTTP error! status: ${res.status}`);
          });
        }
        return res.json();
      })
      .then((data) => {
        let orderData = data;
        if (data && data.status === "success" && data.data) {
          orderData = Array.isArray(data.data) ? data.data[0] : data.data;
        }
        const orderId = orderData.order_id || orderData.id || data.order_id || data.id;
        alert(`Order saved successfully! Order ID: ${orderId}`);
        addLog(`Order #${orderId} saved successfully!`);
        setOrderNo(String(orderId));
        fetchOrders(); // Reload orders list dynamically
      })
      .catch((err) => {
        alert(`Error saving order: ${err.message}`);
        addLog(`Error saving order: ${err.message}`);
      });
  };

  // DATE FORMATTING HELPER
  const formatDateTime = (isoString) => {
    if (!isoString) return "";
    const date = new Date(isoString);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
  };

  // STATUS CUSTOM STYLING
  const getStatusStyle = (status) => {
    const s = (status || "").toLowerCase();
    if (s === "pending" || s === "confirmed") {
      return {
        background: "#f3f4f6",
        color: "#374151",
        border: "1px solid #d1d5db"
      };
    }
    if (s === "shipped") {
      return {
        background: "#e0f2fe",
        color: "#0369a1",
        border: "1px solid #bae6fd"
      };
    }
    if (s === "delivered") {
      return {
        background: "#dcfce7",
        color: "#15803d",
        border: "1px solid #bbf7d0"
      };
    }
    return {
      background: "#f3f4f6",
      color: "#374151",
      border: "1px solid #d1d5db"
    };
  };

  // LOAD ORDER DIRECTLY BY ID
  const loadOrderById = (orderId) => {
    addLog(`Loading details for Order #${orderId}...`);
    fetch(`https://api.codingboss.in/herbal/orders/${orderId}/`, {
      headers: {
        "ngrok-skip-browser-warning": "any",
      }
    })
      .then((res) => {
        if (!res.ok) throw new Error(`Order not found! status: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        let orderData = data;
        if (data && data.status === "success" && data.data) {
          orderData = Array.isArray(data.data) ? data.data[0] : data.data;
        }
        console.log("LOADED ORDER:", orderData);

        // Populate fields
        setOrderNo(String(orderData.id));
        setInvoiceNo("");
        setShippingAddress(orderData.shipping_address || "");
        setCustomerSearch(orderData.customer || "");
        setCustomerName(orderData.customer || "");
        setRemarks(`Loaded Order #${orderData.id}`);

        // Try to match customer to restore id and mobile/email
        const matchedCust = customers.find((c) => c.name === orderData.customer);
        if (matchedCust) {
          setSelectedCustomerId(matchedCust.id);
          setBillingAddress(matchedCust.mobile || "");
          setShippingAddress(orderData.shipping_address || matchedCust.email || "");
          addLog(`Matched Customer: ${orderData.customer} (ID: ${matchedCust.id})`);
        } else {
          addLog(`Warning: Loaded customer "${orderData.customer}" not found in local customers list.`);
        }

        // Map items
        if (Array.isArray(orderData.items)) {
          const mappedItems = orderData.items.map((item) => {
            return {
              itemName: item.product,
              qty: Number(item.quantity || 1),
              rate: Number(item.price || 0),
              amount: Number(item.quantity || 1) * Number(item.price || 0),
              showDropdown: false
            };
          });
          setItems(mappedItems.length > 0 ? mappedItems : [{ itemName: "", qty: 1, rate: 0, amount: 0, showDropdown: false }]);
          addLog(`Successfully loaded ${mappedItems.length} items for Order #${orderData.id}.`);
        }

        alert(`Order #${orderData.id} loaded successfully.`);
        window.scrollTo({ top: 0, behavior: "smooth" });
      })
      .catch((err) => {
        alert(`Error loading order: ${err.message}`);
        addLog(`Error loading order #${orderId}: ${err.message}`);
      });
  };  // PRINT ORDER INVOICE
  const printOrderInvoice = (order) => {
    const orderId = order.order_id || order.id || order.order_no;
    
    const orderDate = new Date(order.created_at || new Date());
    const formattedDate = orderDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-');
    const formattedDateTime = orderDate.toLocaleString('en-US', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

    let itemsHtml = '';
    let subTotal = 0;

    if (order.items && order.items.length > 0) {
      order.items.forEach((item, index) => {
        const qty = Number(item.quantity || 1);
        const rate = parseFloat(item.price || item.unit_price || 0);
        const total = parseFloat(item.row_total || (qty * rate));
        subTotal += total;

        itemsHtml += `
          <tr>
            <td style="text-align: center; border: 1px solid #000; padding: 4px;">${index + 1}</td>
            <td style="border: 1px solid #000; padding: 4px;">${item.sku || '-'}</td>
            <td style="border: 1px solid #000; padding: 4px;">${item.product || item.itemName} ${item.variation_name ? `(${item.variation_name})` : ''}</td>
            <td style="text-align: center; border: 1px solid #000; padding: 4px;">${qty}</td>
            <td style="text-align: right; border: 1px solid #000; padding: 4px;">₹${rate.toFixed(2)}</td>
            <td style="text-align: right; border: 1px solid #000; padding: 4px;">₹${rate.toFixed(2)}</td>
            <td style="text-align: center; border: 1px solid #000; padding: 4px;">-</td>
            <td style="text-align: right; border: 1px solid #000; padding: 4px;">₹${total.toFixed(2)}</td>
            <td style="text-align: center; border: 1px solid #000; padding: 4px;">-</td>
          </tr>
        `;
      });
    } else {
      itemsHtml = `<tr><td colspan="9" style="text-align:center;padding:14px;">No items found</td></tr>`;
    }

    const htmlContent = `
      <html>
        <head>
          <title>Order Receipt</title>
          <style>
            @page { margin: 0; size: auto; }
            body { 
              font-family: 'Courier New', Courier, monospace; 
              font-size: 12px; 
              color: #000; 
              margin: 0; 
              padding: 20px; 
              background: #fff;
            }
            .receipt-container {
              max-width: 800px;
              margin: 0 auto;
            }
            .details-container { display: flex; justify-content: space-between; margin-bottom: 15px; border-bottom: 1px solid #000; padding-bottom: 12px; }
            .details-left { width: 48%; }
            .details-right { width: 48%; }
            p { margin: 3px 0; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 12px; }
            th { border: 1px solid #000; padding: 6px; text-align: center; }
            td { border: 1px solid #000; padding: 6px; }
            .footer-row td { border: 1px solid #000; padding: 6px; font-weight: bold; }
            .tamil-text { text-align: center; font-size: 12px; margin-top: 20px; line-height: 1.6; }
            @media print {
              body { padding: 15px; }
              .receipt-container { max-width: 100%; }
            }
          </style>
        </head>
        <body>
          <div class="receipt-container">
            
            <div class="details-container">
              <div class="details-left">
                <p><b>Memo No:</b> ${order.order_no || orderId} / ${formattedDate}</p>
                <p><b>Customer Name:</b> ${order.customer || '-'}</p>
                <p><b>Customer Phone:</b> ${order.mobile || '-'}</p>
                <p><b>Billing Address:</b> ${order.billing_address || '-'}</p>
                <p><b>Order Type:</b> ${order.mode_of_communication || '-'}</p>
              </div>
              <div class="details-right">
                <p><b>Order Date:</b> ${formattedDateTime}</p>
                <p><b>CRO:</b> -</p>
                <p><b>Payment:</b> ${order.payment_method || 'Online Payment'}</p>
                <p><b>Shipping Address:</b> ${order.shipping_address || '-'}</p>
              </div>
            </div>

            <table>
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>SKU ID</th>
                  <th>Product Name</th>
                  <th>Qty</th>
                  <th>MRP</th>
                  <th>Rate</th>
                  <th>Tax</th>
                  <th>Total</th>
                  <th>Wt</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
                <tr class="footer-row">
                  <td colspan="7" style="text-align: right;">Sub Total</td>
                  <td colspan="2" style="text-align: right;">₹${subTotal.toFixed(2)}</td>
                </tr>
                <tr class="footer-row">
                  <td colspan="7" style="text-align: right;">Shipping Charges</td>
                  <td colspan="2" style="text-align: right;">₹${parseFloat(order.shipping_charges || 0).toFixed(2)}</td>
                </tr>
                <tr class="footer-row">
                  <td colspan="7" style="text-align: right;">Grand Total</td>
                  <td colspan="2" style="text-align: right;">₹${parseFloat(order.total_amount || order.total || 0).toFixed(2)}</td>
                </tr>
              </tbody>
            </table>

            <div class="tamil-text">
              அன்புடையீர் வணக்கம், புதிய பொருட்கள்: 1) வல்லாரை மிக்சர், 2) கருப்பட்டி அல்வா 3) Rice Kanji Shampoo<br/>
              ...தங்கள் ஆர்டர்களை 5 மணிக்குள் அனுப்புங்கள். Order Support No: 9788122001-. நன்றி. WhatsApp Complaint-<br/>
              9965582001 (First Employee) எமது பொருட்களைப் போன்றே வரும் போலி பொருட்களைத் தவிருங்கள்... ஜூலை<br/>
              மாதம் மட்டும் 500 ML செம்பருத்தி ஷாம்புக்கு ஒரு சிவப்பு சந்தன சோப்பு இலவசம் .. நன்றி. - சுந்தர்ராஜ்,<br/>
              முதன்மை பணியாளர்.
            </div>
          </div>
          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `;

    const pw = window.open('', '_blank', 'width=800,height=600');
    if (pw) {
      pw.document.write(htmlContent);
      pw.document.close();
      addLog(`Invoice for Order #${orderId} opened for printing.`);
    } else {
      alert('Popup blocked! Please allow popups for this site to print invoices.');
    }
  };

  // TOGGLE APPROVE ORDER
  const handleApproveOrder = (orderId) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.order_id === orderId || o.id === orderId) {
          const newStatus = !o.isApproved;
          addLog(`Order #${orderId} approval ${newStatus ? 'granted' : 'cancelled'}.`);
          return { ...o, isApproved: newStatus };
        }
        return o;
      })
    );
  };

  // UPDATE ORDER STATUS
  const handleStatusChange = (orderId, newStatus) => {
    // Optimistic UI update
    setOrders((prev) =>
      prev.map((o) => (o.order_id === orderId || o.id === orderId ? { ...o, status: newStatus } : o))
    );
    addLog(`Updating status of Order #${orderId} to "${newStatus}"...`);

    fetch(`https://api.codingboss.in/herbal/orders/${orderId}/`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "any",
      },
      body: JSON.stringify({ status: newStatus })
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.json();
      })
      .then(() => {
        addLog(`Order #${orderId} status successfully updated to "${newStatus}" on backend.`);
        fetchOrders();
      })
      .catch((err) => {
        addLog(`Status update failed on backend (remains locally): ${err.message}`);
      });
  };

  // MODIFY BUTTON HANDLER
  const handleModify = () => {
    const orderIdInput = prompt("Enter Order ID to fetch and modify:");
    if (!orderIdInput) return;
    loadOrderById(orderIdInput);
  };

  // RESET / NEW ENTRY
  const handleNew = () => {
    setOrderNo("");
    setInvoiceNo("");
    setCustomerSearch("");
    setCustomerName("");
    setBillingAddress("");
    setShippingAddress("");
    setPaymentMethod("Cash");
    setRemarks("");
    setShippingCharge(0);
    setSelectedCustomerId("");
    setItems([{ itemName: "", qty: 1, rate: 0, amount: 0, showDropdown: false }]);
    addLog("Form cleared for a new order entry.");
    alert("Form cleared. Ready for new order.");
  };

  const subTotal = items.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  const total = subTotal + Number(shippingCharge || 0);

  const filteredCustomers = customers.filter((c) =>
    (c.name || "").toLowerCase().includes(customerSearch.toLowerCase())
  );

  return (
    <div className="home-container">
      <div className="header">
        <h2>
          <video
            className="brand-video"
            src={headerVideo}
            autoPlay
            muted
            loop
            playsInline
          ></video>
          <img
            className="brand-name-logo"
            src={brandNameLogo}
            alt="Dharani Herbbals"
          />
        </h2>
        <p>Create Order System</p>
      </div>

      {/* ERROR BANNERS */}
      {(customerError || productError) && (
        <div style={{
          background: "#ffeeef",
          border: "1px solid #ffcccc",
          color: "#dd3333",
          padding: "12px",
          borderRadius: "8px",
          marginBottom: "16px",
          fontSize: "14px"
        }}>
          {customerError && <div style={{ marginBottom: productError ? "8px" : "0" }}><strong>⚠️ Customer Fetch Error:</strong> {customerError}</div>}
          {productError && <div><strong>⚠️ Product Fetch Error:</strong> {productError}</div>}
        </div>
      )}

      {/* DEBUG STATUS BADGES */}
      <div style={{
        background: "#e0e7ff",
        border: "1px solid #c7d2fe",
        padding: "8px 12px",
        borderRadius: "8px",
        marginBottom: "16px",
        fontSize: "13px",
        display: "flex",
        gap: "16px",
        color: "#4f46e5",
        fontWeight: "600"
      }}>
        <span>👥 Customers loaded: {customers.length}</span>
        <span>📦 Products loaded: {products.length}</span>
      </div>

      {/* CUSTOMER FORM */}
      <div className="voucher-card">
        <h3>Customer Details</h3>

        <div className="form-grid">
          <div>
            <label>Order No</label>
            <input
              className="input-field"
              value={orderNo}
              onChange={(e) => setOrderNo(e.target.value)}
            />
          </div>

          <div>
            <label>Invoice Number</label>
            <input
              className="input-field"
              value={invoiceNo}
              onChange={(e) => setInvoiceNo(e.target.value)}
            />
          </div>

          {/* CUSTOMER SEARCH */}
          <div style={{ position: "relative" }}>
            <label>Customer Name</label>

            <input
              className="input-field"
              value={customerSearch}
              placeholder="Type customer name..."
              onChange={(e) => {
                setCustomerSearch(e.target.value);
                setShowCustomerDropdown(true);
              }}
              onFocus={() => setShowCustomerDropdown(true)}
            />

            {showCustomerDropdown && (
              <div className="autocomplete-box">
                {filteredCustomers.length > 0 ? (
                  filteredCustomers.map((c) => (
                    <div
                      key={c.id}
                      className="autocomplete-item"
                      onClick={() => {
                        setCustomerSearch(c.name);
                        setShowCustomerDropdown(false);
                        setSelectedCustomerId(c.id);

                        setCustomerName(c.name);
                        setBillingAddress(c.mobile);
                        setShippingAddress(c.email || "");
                      }}
                    >
                      <div style={{ fontWeight: "600" }}>{c.name}</div>
                      <div style={{ fontSize: "12px", color: "#666" }}>
                        {c.mobile}
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ padding: "10px", color: "#999" }}>
                    No customer found
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <label>Billing Address</label>
            <input
              className="input-field"
              value={billingAddress}
              onChange={(e) => setBillingAddress(e.target.value)}
            />
          </div>

          <div>
            <label>Delivery Address</label>
            <input
              className="input-field"
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
            />
          </div>

          <div>
            <label>Payment Method</label>
            <select
              className="input-field"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option>Cash</option>
              <option>UPI</option>
              <option>Card</option>
            </select>
          </div>

          <div>
            <label>Delivery Charge</label>
            <input
              type="number"
              className="input-field"
              value={shippingCharge}
              onChange={(e) => setShippingCharge(Number(e.target.value))}
            />
          </div>

          <div>
            <label>Remarks</label>
            <textarea
              className="input-field"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* TABLE */}
      <div className="table-wrapper">
        <table className="voucher-table">
          <thead>
            <tr>
              <th>SL</th>
              <th>Item</th>
              <th>Qty</th>
              <th>Rate</th>
              <th>Amount</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {items.map((item, index) => (
              <tr key={index}>
                <td>{index + 1}</td>

                <td>
                  <input
                    className="input-field"
                    value={item.itemName}
                    placeholder="Type to search product..."
                    list={`products-datalist-${index}`}
                    onChange={(e) =>
                      handleChange(index, "itemName", e.target.value)
                    }
                  />
                  <datalist id={`products-datalist-${index}`}>
                    {products.map((p, i) => (
                      <option key={i} value={p.name}>
                        Rate: ₹{p.customer_price || p.price || p.mrp || 0}
                      </option>
                    ))}
                  </datalist>
                </td>

                <td>
                  <input
                    type="number"
                    className="input-field"
                    value={item.qty}
                    onChange={(e) =>
                      handleChange(index, "qty", Number(e.target.value))
                    }
                  />
                </td>

                <td>{item.rate}</td>
                <td>₹ {item.amount}</td>

                <td>
                  <button
                    className="delete-btn"
                    onClick={() => deleteRow(index)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* TOTALS BAR */}
      <div style={{
        display: "flex",
        justifyContent: "flex-end",
        alignItems: "center",
        gap: "40px",
        backgroundColor: "#ffffff",
        padding: "16px 24px",
        borderRadius: "12px",
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.05)",
        border: "1px solid #e2e8f0",
        marginTop: "16px",
        marginBottom: "24px"
      }}>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <span style={{ color: "#64748b", fontWeight: "600", textTransform: "uppercase", fontSize: "13px", letterSpacing: "0.5px" }}>Sub Total:</span>
          <span style={{ color: "#334155", fontWeight: "700", fontSize: "16px" }}>₹ {subTotal}</span>
        </div>
        <div style={{ width: "1px", height: "30px", backgroundColor: "#cbd5e1" }}></div>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <span style={{ color: "#64748b", fontWeight: "600", textTransform: "uppercase", fontSize: "13px", letterSpacing: "0.5px" }}>Shipping:</span>
          <span style={{ color: "#334155", fontWeight: "700", fontSize: "16px" }}>₹ {shippingCharge}</span>
        </div>
        <div style={{ width: "1px", height: "30px", backgroundColor: "#cbd5e1" }}></div>
        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <span style={{ color: "#0f172a", fontWeight: "800", textTransform: "uppercase", fontSize: "16px", letterSpacing: "0.5px" }}>Grand Total:</span>
          <span style={{ color: "#16a34a", fontWeight: "900", fontSize: "24px" }}>₹ {total}</span>
        </div>
      </div>

      {/* BUTTONS */}
      <div className="button-group">
        <button className="btn" onClick={addRow}>
          Add Item
        </button>
        <button className="btn" onClick={handleSave}>Save</button>
        <button className="btn" onClick={handleModify}>Modify</button>
        <button className="btn" onClick={handleNew}>New</button>
        <button className="btn cancel-btn" onClick={handleNew}>Cancel</button>
      </div>

      {/* SAVED ORDERS LIST (MATCHING DESIGN SPEC) */}
     <div className="voucher-card saved-orders-card">
  <div className="saved-orders-header">
    <h3>📋 Saved Orders List</h3>
<button
  onClick={fetchOrders}
  style={{
    background: "#22c55e",
    color: "white",
    border: "none",
    padding: "10px 18px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "600"
  }}
>
  🔄 Refresh List
</button>
  </div>

  <div className="table-wrapper">
    <table className="voucher-table">
      <thead>
        <tr>
          <th>ORDER ID</th>
          <th>CUSTOMER</th>
          <th>DATE & TIME</th>
          <th>ITEMS</th>
          <th>TOTAL</th>
          <th>STATUS</th>
          <th>ACTION</th>
        </tr>
      </thead>

      <tbody>
        {orders.length > 0 ? (
          orders.map((order, idx) => {
            const orderId = order.order_id || order.id;
            const totalAmt = order.total_amount || order.total || "0.00";

            let itemsText = "No items";

            if (
              Array.isArray(order.items) &&
              order.items.length > 0
            ) {
              itemsText = order.items
                .map(
                  (it) =>
                    it.product || "Unknown Product"
                )
                .join(", ");
            }

            return (
              <tr key={idx}>
                <td>
                  <span className="order-badge">
                    #{orderId}
                  </span>
                </td>

                <td>
                  <div className="customer-name">
                    {order.customer}
                  </div>

                  {order.mobile && (
                    <div className="customer-mobile">
                      📞 {order.mobile}
                    </div>
                  )}
                </td>

                <td className="date-cell">
                  🕒{" "}
                  {formatDateTime(
                    order.created_at || order.date
                  )}
                </td>

                <td className="items-cell">
                  📦 {itemsText}
                </td>

                <td className="amount-cell">
                  ₹
                  {Number(totalAmt).toFixed(2)}
                </td>

                <td>
                  <select
                    value={
                      order.status || "pending"
                    }
                    onChange={(e) =>
                      handleStatusChange(
                        orderId,
                        e.target.value
                      )
                    }
                    style={{
                      ...getStatusStyle(
                        order.status
                      ),
                      padding: "8px 12px",
                      borderRadius: "20px",
                      fontWeight: "600",
                      border: "none",
                    }}
                  >
                    <option value="pending">
                      Pending
                    </option>
                    <option value="confirmed">
                      Confirmed
                    </option>
                    <option value="shipped">
                      Shipped
                    </option>
                    <option value="delivered">
                      Delivered
                    </option>
                  </select>
                </td>

                <td>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => handleApproveOrder(orderId)}
                      style={{
                        padding: "6px 12px",
                        backgroundColor: order.isApproved ? "#10b981" : "#f59e0b",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                        fontWeight: "500"
                      }}
                      title={order.isApproved ? "Click to cancel approval" : "Click to approve"}
                    >
                      {order.isApproved ? "✅ Approved" : "Approve"}
                    </button>
                    <button
                      onClick={() => {
                        if (order.isApproved) {
                          printOrderInvoice(order);
                        } else {
                          alert('Please approve the order before printing!');
                        }
                      }}
                      className="print-btn"
                      style={{
                        opacity: order.isApproved ? 1 : 0.5,
                        cursor: order.isApproved ? "pointer" : "not-allowed"
                      }}
                    >
                      🖨️ Print
                    </button>
                  </div>
                </td>
              </tr>
            );
          })
        ) : (
          <tr>
            <td
              colSpan="7"
              style={{
                textAlign: "center",
                padding: "20px",
              }}
            >
              No saved orders found.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
</div>

      {/* SYSTEM LOGS */}
     
    </div>
  );
}

export default Home;
