import 'dart:async';
import 'package:flutter/material.dart';
import '../theme/app_text_styles.dart';

/// 6th Screen: Two-phase animated payment processing screen
/// ("Connecting Securely" -> "Processing payment of ₹X") with sliding lavender-purple pill.
class PaymentProcessingScreen extends StatefulWidget {
  const PaymentProcessingScreen({
    super.key,
    required this.formattedAmount,
    this.duration = const Duration(milliseconds: 2800),
  });

  final String formattedAmount;
  final Duration duration;

  @override
  State<PaymentProcessingScreen> createState() => _PaymentProcessingScreenState();
}

class _PaymentProcessingScreenState extends State<PaymentProcessingScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  bool _showProcessingText = false;
  Timer? _phaseTimer;
  Timer? _doneTimer;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 850),
    )..repeat(reverse: true);

    _phaseTimer = Timer(const Duration(milliseconds: 1100), () {
      if (mounted) setState(() => _showProcessingText = true);
    });

    _doneTimer = Timer(widget.duration, () {
      if (mounted) Navigator.of(context).pop(true);
    });
  }

  @override
  void dispose() {
    _phaseTimer?.cancel();
    _doneTimer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.paddingOf(context).bottom;

    return PopScope(
      canPop: false,
      child: Scaffold(
        backgroundColor: const Color(0xFF19191B),
        body: SafeArea(
          child: Column(
            children: [
              const Spacer(),

              // Sliding lavender-purple pill indicator
              Center(
                child: Container(
                  width: 96,
                  height: 36,
                  padding: const EdgeInsets.all(2),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF3E5FF),
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: AnimatedBuilder(
                    animation: _controller,
                    builder: (context, child) {
                      final t = Curves.easeInOut.transform(_controller.value);
                      return Align(
                        alignment: Alignment(-1.0 + (2.0 * t), 0),
                        child: Container(
                          width: 32,
                          height: 32,
                          decoration: const BoxDecoration(
                            color: Color(0xFFBA75FF),
                            shape: BoxShape.circle,
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ),

              const SizedBox(height: 28),

              AnimatedSwitcher(
                duration: const Duration(milliseconds: 220),
                child: Text(
                  _showProcessingText
                      ? 'Processing payment of ₹${widget.formattedAmount}'
                      : 'Connecting Securely',
                  key: ValueKey(_showProcessingText),
                  style: AppTextStyles.sectionTitle.copyWith(
                    fontSize: 17.5,
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                  ),
                  textAlign: TextAlign.center,
                ),
              ),

              const Spacer(),

              Padding(
                padding: EdgeInsets.fromLTRB(24, 0, 24, bottomInset > 0 ? 12 : 24),
                child: AnimatedOpacity(
                  opacity: _showProcessingText ? 1.0 : 0.0,
                  duration: const Duration(milliseconds: 220),
                  child: Text(
                    'Please do not press back or close the app',
                    style: AppTextStyles.transferLabel.copyWith(
                      fontSize: 13.5,
                      color: const Color(0xFFC6C6CC),
                      fontWeight: FontWeight.w500,
                    ),
                    textAlign: TextAlign.center,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
