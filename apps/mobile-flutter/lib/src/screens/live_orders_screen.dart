import 'package:flutter/material.dart';
import '../models/order_model.dart';
import '../services/api_service.dart';

class LiveOrdersScreen extends StatefulWidget {
  const LiveOrdersScreen({super.key});

  @override
  State<LiveOrdersScreen> createState() => _LiveOrdersScreenState();
}

class _LiveOrdersScreenState extends State<LiveOrdersScreen> {
  List<CustomerOrderModel> _orders = [];
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _loadSampleOrders();
  }

  void _loadSampleOrders() {
    // Initial sample fallback data matching seed
    setState(() {
      _orders = [
        CustomerOrderModel(
          id: '1',
          orderNumber: 'PHP-2026-0001',
          trackingCode: 'PHP-101',
          pickupCode: '4291',
          customerName: 'Amit Verma',
          customerPhone: '+91 9988776655',
          status: 'QUEUED',
          paymentStatus: 'PAID',
          paymentMethod: 'UPI_ONLINE',
          grandTotal: 36.0,
          items: [
            OrderItemModel(
              id: 'item-1',
              fileName: 'College_Project_Report_Final.pdf',
              pageCount: 18,
              copies: 1,
              paperSize: 'A4',
              colorMode: 'BW',
              isDuplex: false,
              itemTotal: 36.0,
            ),
          ],
          createdAt: DateTime.now(),
        ),
      ];
    });
  }

  Future<void> _fetchOrders() async {
    setState(() => _isLoading = true);
    try {
      final orders = await ApiService.getLiveOrders();
      setState(() => _orders = orders);
    } catch (_) {
      // Keep sample data if backend not currently reachable
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'QUEUED':
        return Colors.amber.shade700;
      case 'PROCESSING':
      case 'PRINTING':
        return Colors.blue.shade600;
      case 'READY_FOR_PICKUP':
      case 'COMPLETED':
        return Colors.green.shade600;
      default:
        return Colors.grey.shade600;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Live Print Orders 🖨️'),
        actions: [
          IconButton(
            icon: const Icon(Icons.notifications_active, color: Colors.amber),
            tooltip: 'Sound alert on order is active',
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Order Chime sound alert active!')),
              );
            },
          ),
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _fetchOrders,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _fetchOrders,
              child: _orders.isEmpty
                  ? const Center(child: Text('Koi naya order nahi hai (No orders)'))
                  : ListView.builder(
                      padding: const EdgeInsets.all(12),
                      itemCount: _orders.length,
                      itemBuilder: (context, index) {
                        final order = _orders[index];
                        return Card(
                          margin: const EdgeInsets.only(bottom: 12),
                          child: Padding(
                            padding: const EdgeInsets.all(16),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(
                                      order.orderNumber,
                                      style: const TextStyle(
                                        fontSize: 16,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 10,
                                        vertical: 4,
                                      ),
                                      decoration: BoxDecoration(
                                        color: _getStatusColor(order.status).withOpacity(0.1),
                                        borderRadius: BorderRadius.circular(16),
                                        border: Border.all(
                                          color: _getStatusColor(order.status),
                                        ),
                                      ),
                                      child: Text(
                                        order.status,
                                        style: TextStyle(
                                          color: _getStatusColor(order.status),
                                          fontSize: 12,
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                Row(
                                  children: [
                                    const Icon(Icons.person, size: 16, color: Colors.grey),
                                    const SizedBox(width: 4),
                                    Text(order.customerName ?? 'Walk-in Customer'),
                                    const Spacer(),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 2,
                                      ),
                                      decoration: BoxDecoration(
                                        color: Colors.grey.shade100,
                                        borderRadius: BorderRadius.circular(6),
                                      ),
                                      child: Text(
                                        'Token: ${order.pickupCode}',
                                        style: const TextStyle(
                                          fontWeight: FontWeight.bold,
                                          fontSize: 13,
                                          color: Colors.blueAccent,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const Divider(height: 20),
                                ...order.items.map((item) => Padding(
                                      padding: const EdgeInsets.only(bottom: 4),
                                      child: Row(
                                        children: [
                                          const Icon(Icons.description, size: 16),
                                          const SizedBox(width: 8),
                                          Expanded(
                                            child: Text(
                                              item.fileName,
                                              style: const TextStyle(fontSize: 13),
                                              overflow: TextOverflow.ellipsis,
                                            ),
                                          ),
                                          Text(
                                            '${item.copies}x (${item.pageCount}p, ${item.colorMode})',
                                            style: const TextStyle(
                                              fontSize: 12,
                                              color: Colors.grey,
                                            ),
                                          ),
                                        ],
                                      ),
                                    )),
                                const SizedBox(height: 12),
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(
                                      '₹${order.grandTotal.toStringAsFixed(2)} (${order.paymentMethod})',
                                      style: const TextStyle(
                                        fontSize: 16,
                                        fontWeight: FontWeight.bold,
                                        color: Colors.green,
                                      ),
                                    ),
                                    Row(
                                      children: [
                                        OutlinedButton(
                                          onPressed: () {
                                            setState(() {
                                              _orders[index] = CustomerOrderModel(
                                                id: order.id,
                                                orderNumber: order.orderNumber,
                                                trackingCode: order.trackingCode,
                                                pickupCode: order.pickupCode,
                                                customerName: order.customerName,
                                                customerPhone: order.customerPhone,
                                                status: 'PRINTING',
                                                paymentStatus: order.paymentStatus,
                                                paymentMethod: order.paymentMethod,
                                                grandTotal: order.grandTotal,
                                                items: order.items,
                                                createdAt: order.createdAt,
                                              );
                                            });
                                          },
                                          child: const Text('Print Now'),
                                        ),
                                        const SizedBox(width: 8),
                                        ElevatedButton(
                                          onPressed: () {
                                            setState(() {
                                              _orders[index] = CustomerOrderModel(
                                                id: order.id,
                                                orderNumber: order.orderNumber,
                                                trackingCode: order.trackingCode,
                                                pickupCode: order.pickupCode,
                                                customerName: order.customerName,
                                                customerPhone: order.customerPhone,
                                                status: 'COMPLETED',
                                                paymentStatus: 'PAID',
                                                paymentMethod: order.paymentMethod,
                                                grandTotal: order.grandTotal,
                                                items: order.items,
                                                createdAt: order.createdAt,
                                              );
                                            });
                                          },
                                          child: const Text('Done'),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
            ),
    );
  }
}
