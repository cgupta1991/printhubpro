class OrderItemModel {
  final String id;
  final String fileName;
  final int pageCount;
  final int copies;
  final String paperSize;
  final String colorMode;
  final bool isDuplex;
  final double itemTotal;

  OrderItemModel({
    required this.id,
    required this.fileName,
    required this.pageCount,
    required this.copies,
    required this.paperSize,
    required this.colorMode,
    required this.isDuplex,
    required this.itemTotal,
  });

  factory OrderItemModel.fromJson(Map<String, dynamic> json) {
    return OrderItemModel(
      id: json['id'] ?? '',
      fileName: json['fileName'] ?? 'Document',
      pageCount: json['pageCount'] ?? 1,
      copies: json['copies'] ?? 1,
      paperSize: json['paperSize'] ?? 'A4',
      colorMode: json['colorMode'] ?? 'BW',
      isDuplex: json['isDuplex'] ?? false,
      itemTotal: (json['itemTotal'] as num?)?.toDouble() ?? 0.0,
    );
  }
}

class CustomerOrderModel {
  final String id;
  final String orderNumber;
  final String trackingCode;
  final String pickupCode;
  final String? customerName;
  final String? customerPhone;
  final String status;
  final String paymentStatus;
  final String paymentMethod;
  final double grandTotal;
  final List<OrderItemModel> items;
  final DateTime createdAt;

  CustomerOrderModel({
    required this.id,
    required this.orderNumber,
    required this.trackingCode,
    required this.pickupCode,
    this.customerName,
    this.customerPhone,
    required this.status,
    required this.paymentStatus,
    required this.paymentMethod,
    required this.grandTotal,
    required this.items,
    required this.createdAt,
  });

  factory CustomerOrderModel.fromJson(Map<String, dynamic> json) {
    var rawItems = json['items'] as List? ?? [];
    List<OrderItemModel> parsedItems =
        rawItems.map((i) => OrderItemModel.fromJson(i)).toList();

    return CustomerOrderModel(
      id: json['id'] ?? '',
      orderNumber: json['orderNumber'] ?? '',
      trackingCode: json['trackingCode'] ?? '',
      pickupCode: json['pickupCode'] ?? '0000',
      customerName: json['customerName'],
      customerPhone: json['customerPhone'],
      status: json['status'] ?? 'QUEUED',
      paymentStatus: json['paymentStatus'] ?? 'PENDING',
      paymentMethod: json['paymentMethod'] ?? 'COUNTER_CASH',
      grandTotal: (json['grandTotal'] as num?)?.toDouble() ?? 0.0,
      items: parsedItems,
      createdAt: json['createdAt'] != null
          ? DateTime.parse(json['createdAt'])
          : DateTime.now(),
    );
  }
}
