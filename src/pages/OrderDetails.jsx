import React, { useState, useEffect } from 'react';
import { FileText, User, MapPin, Package } from 'lucide-react';
import './OrderDetails.css';

const OrderDetails = ({ orderId }) => {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!orderId) return;
    const fetchOrder = async () => {
      try {
        setLoading(true);
        const response = await fetch(`https://api.codingboss.in/herbal/orders/${orderId}/`);
        if (!response.ok) {
          throw new Error('Failed to fetch order details');
        }
        const data = await response.json();
        let orderData = data;
        if (data && data.status === "success" && data.data) {
          orderData = Array.isArray(data.data) ? data.data[0] : data.data;
        }
        setOrder(orderData);
        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId]);

  if (!orderId) return null;

  if (loading) {
    return <div className="loading-state">Loading Order Details...</div>;
  }

  if (error) {
    return <div className="error-state">Error: {error}</div>;
  }

  if (!order) {
    return null;
  }

  // Calculate total quantity
  const totalQuantity = order.items?.reduce((acc, item) => acc + item.quantity, 0) || 0;

  // Format date nicely
  const formattedDate = new Date(order.created_at).toLocaleString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).replace(/\//g, '-').toUpperCase();

  const handlePrint = () => {
    if (!order) return;

    // Formatting date as 21-Jul-2026
    const orderDate = new Date(order.created_at || new Date());
    const formattedDate = orderDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-');
    const formattedDateTime = orderDate.toLocaleString('en-US', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

    let itemsHtml = '';
    let subTotal = 0;

    if (order.items && order.items.length > 0) {
      order.items.forEach((item, index) => {
        const qty = item.quantity || 1;
        const rate = parseFloat(item.unit_price || 0);
        const total = parseFloat(item.row_total || (qty * rate));
        subTotal += total;

        itemsHtml += `
          <tr>
            <td style="text-align: center; border: 1px solid #000; padding: 4px;">${index + 1}</td>
            <td style="border: 1px solid #000; padding: 4px;">${item.sku || '-'}</td>
            <td style="border: 1px solid #000; padding: 4px;">${item.product} ${item.variation_name ? `(${item.variation_name})` : ''}</td>
            <td style="text-align: center; border: 1px solid #000; padding: 4px;">${qty}</td>
            <td style="text-align: right; border: 1px solid #000; padding: 4px;">₹${rate.toFixed(2)}</td>
            <td style="text-align: right; border: 1px solid #000; padding: 4px;">₹${rate.toFixed(2)}</td>
            <td style="text-align: center; border: 1px solid #000; padding: 4px;">-</td>
            <td style="text-align: right; border: 1px solid #000; padding: 4px;">₹${total.toFixed(2)}</td>
            <td style="text-align: center; border: 1px solid #000; padding: 4px;">-</td>
          </tr>
        `;
      });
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
                <p><b>Memo No:</b> ${order.order_no} / ${formattedDate}</p>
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
                  <td colspan="2" style="text-align: right;">₹${parseFloat(order.total_amount || 0).toFixed(2)}</td>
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

    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
    } else {
      alert('Please allow popups to print.');
    }
  };

  return (
    <div className="order-details-container">
      
      {/* ORDER INFORMATION CARD */}
      <div className="info-card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 className="card-title"><FileText size={20} /> Order Information</h3>
          <button 
            onClick={handlePrint}
            style={{ 
              padding: '6px 12px', 
              background: '#f1f5f9', 
              color: '#0f172a', 
              border: '1px solid #e2e8f0', 
              borderRadius: '6px', 
              cursor: 'pointer', 
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            🖨️ Print
          </button>
        </div>
        <div className="info-list">
          <div className="info-row">
            <span className="info-label">Order Number</span>
            <span className="info-value value-blue">{order.order_no}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Invoice Number</span>
            <span className="info-value">{order.invoice_number || '-'}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Total Quantity</span>
            <span className="info-value">{totalQuantity}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Order Date</span>
            <span className="info-value">{formattedDate}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Order Type</span>
            <span className="info-value">{order.mode_of_communication || '-'}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Logistics</span>
            <span className="info-value">{order.logistics || '-'}</span>
          </div>
        </div>
      </div>

    </div>
  );
};

export default OrderDetails;
