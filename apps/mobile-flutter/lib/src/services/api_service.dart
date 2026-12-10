import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/order_model.dart';

class ApiService {
  // Configurable base URL (can point to local LAN IP or cloud backend)
  static String baseUrl = 'http://10.0.2.2:4000/api/v1'; // Default Android emulator host
  static String? authToken;

  static void setAuthToken(String token) {
    authToken = token;
  }

  static Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (authToken != null) 'Authorization': 'Bearer $authToken',
      };

  // Login
  static asyncLogin(String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email, 'password': password}),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      final token = data['data']['token'];
      setAuthToken(token);
      return data['data'];
    } else {
      throw Exception('Login failed: ${response.body}');
    }
  }

  // Fetch Live Orders
  static Future<List<CustomerOrderModel>> getLiveOrders() async {
    final response = await http.get(
      Uri.parse('$baseUrl/orders'),
      headers: _headers,
    );

    if (response.statusCode == 200) {
      final json = jsonDecode(response.body);
      final List rawList = json['data'] ?? [];
      return rawList.map((e) => CustomerOrderModel.fromJson(e)).toList();
    } else {
      throw Exception('Failed to load orders: ${response.statusCode}');
    }
  }

  // Update Order Status
  static Future<bool> updateOrderStatus(String orderId, String status) async {
    final response = await http.patch(
      Uri.parse('$baseUrl/orders/$orderId/status'),
      headers: _headers,
      body: jsonEncode({'status': status}),
    );

    return response.statusCode == 200;
  }

  // Today's summary
  static Future<Map<String, dynamic>> getTodaySummary() async {
    final response = await http.get(
      Uri.parse('$baseUrl/orders/summary/today'),
      headers: _headers,
    );

    if (response.statusCode == 200) {
      return jsonDecode(response.body)['data'];
    }
    return {};
  }
}
