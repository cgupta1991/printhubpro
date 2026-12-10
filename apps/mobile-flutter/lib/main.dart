import 'package:flutter/material.dart';
import 'src/theme/app_theme.dart';
import 'src/screens/home_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const PrintHubApp());
}

class PrintHubApp extends StatelessWidget {
  const PrintHubApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Print Hub Pro — Shop Companion',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      home: const HomeScreen(),
    );
  }
}
