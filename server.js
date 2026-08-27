const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const orders = {};

// 1. Get All Orders (Admin API)
app.get('/api/admin/orders', (req, res) => {
  const orderList = Object.values(orders).reverse();
  res.json({ success: true, orders: orderList });
});

// 2. Update Order Status (Admin Action)
app.post('/api/admin/order-status', (req, res) => {
  const { orderId, status } = req.body;
  if (!orders[orderId]) {
    return res.status(404).json({ success: false, message: 'Order not found' });
  }
  orders[orderId].delivery.status = status;
  io.emit('order-status-changed', { orderId, status });
  console.log(`🔄 Status Updated: ${orderId} -> ${status}`);
  res.json({ success: true, order: orders[orderId] });
});

// 3. Create Order
app.post('/api/orders/create', (req, res) => {
  const { customer, items, pricing, payment } = req.body;
  const orderId = `TB-${Math.floor(10000 + Math.random() * 90000)}`;
  const otp = Math.floor(1000 + Math.random() * 9000).toString();

  const newOrder = {
    orderId,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    customer: customer || { name: 'Customer', phone: '9876543210', address: 'Mumbai' },
    items: items || [],
    pricing: pricing || { grandTotal: 0 },
    payment: payment || { method: 'upi', status: 'completed' },
    delivery: {
      otp,
      status: 'Order Placed',
      rider: {
        name: 'Raju Kumar',
        phone: '+919876543210',
        vehicle: 'EV Scooter (MH-02-EK-4821)'
      }
    }
  };

  orders[orderId] = newOrder;
  
  // Real-time broadcast to Admin Dashboard
  io.emit('new-order-received', newOrder);
  
  console.log(`📦 New Order Placed: ${orderId} | Total: ₹${newOrder.pricing.grandTotal}`);
  res.status(201).json({ success: true, order: newOrder });
});

// 4. Track Order API
app.get('/api/orders/track/:orderId', (req, res) => {
  const order = orders[req.params.orderId.toUpperCase()];
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  res.json({ success: true, order });
});

// Socket.io Live GPS
io.on('connection', (socket) => {
  socket.on('start-tracking', (orderId) => {
    let step = 0;
    const roadPoints = [
      { lat: 19.1136, lng: 72.8697 },
      { lat: 19.1148, lng: 72.8715 },
      { lat: 19.1162, lng: 72.8742 },
      { lat: 19.1175, lng: 72.8770 },
      { lat: 19.1188, lng: 72.8795 },
      { lat: 19.1198, lng: 72.8812 }
    ];

    const gpsInterval = setInterval(() => {
      if (step < roadPoints.length) {
        socket.emit('rider-location-update', {
          orderId,
          location: roadPoints[step],
          distance: Math.max(80, (roadPoints.length - step) * 150),
          etaMins: Math.max(1, (roadPoints.length - step) * 2)
        });
        step++;
      } else {
        socket.emit('order-delivered', { orderId, message: 'Rider reached doorstep!' });
        clearInterval(gpsInterval);
      }
    }, 3500);

    socket.on('disconnect', () => clearInterval(gpsInterval));
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🎁 TohfaBox Live Server running on http://localhost:${PORT}`);
});