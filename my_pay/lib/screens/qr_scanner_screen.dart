import 'package:flutter/material.dart';
import '../theme/app_colors.dart';
import '../theme/app_text_styles.dart';
import '../utils/upi_qr_parser.dart';
import 'pay_amount_screen.dart';

/// 2nd Screen: "Scan any QR" screen matching the dark camera overlay layout,
/// purple corner brackets, Upload QR / Torch buttons, and cashback footer.
class QrScannerScreen extends StatefulWidget {
  const QrScannerScreen({super.key});

  @override
  State<QrScannerScreen> createState() => _QrScannerScreenState();
}

class _QrScannerScreenState extends State<QrScannerScreen> {
  bool _torchOn = false;

  void _openPayWithQr(String rawQr) {
    final parsed = UpiQrData.parse(rawQr);
    if (parsed == null) {
      _showNotice('Invalid UPI QR code');
      return;
    }
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => PayAmountScreen(qrData: parsed)),
    );
  }

  void _showNotice(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(message),
          duration: const Duration(milliseconds: 1400),
          backgroundColor: AppColors.cardBg,
        ),
      );
  }

  @override
  Widget build(BuildContext context) {
    final topInset = MediaQuery.paddingOf(context).top;
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    final screenWidth = MediaQuery.sizeOf(context).width;
    final scanBoxSize = (screenWidth * 0.78).clamp(230.0, 290.0);

    return Scaffold(
      backgroundColor: const Color(0xFF1C1D1B),
      body: Stack(
        fit: StackFit.expand,
        children: [
          // Simulated subtle camera viewfinder surface
          Container(
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  Color(0xFFAEB0A8),
                  Color(0xFFC2C3BA),
                  Color(0xFF9E9F97),
                ],
              ),
            ),
          ),

          // Dark scrim with clear rounded-square cutout + purple corner brackets
          CustomPaint(
            painter: _ScannerOverlayPainter(
              boxSize: scanBoxSize,
              centerYOffset: -42,
              torchOn: _torchOn,
            ),
          ),

          // Foreground UI
          SafeArea(
            child: Column(
              children: [
                // Top Bar
                Padding(
                  padding: EdgeInsets.fromLTRB(12, topInset > 0 ? 6 : 12, 18, 0),
                  child: Row(
                    children: [
                      IconButton(
                        onPressed: () => Navigator.of(context).pop(),
                        icon: const Icon(Icons.arrow_back_rounded, color: Colors.white, size: 24),
                      ),
                      const SizedBox(width: 4),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              'Scan any QR',
                              style: AppTextStyles.sectionTitle.copyWith(fontSize: 18),
                            ),
                            const SizedBox(height: 1),
                            Text(
                              'All UPI QR Codes • Instant Scan & Pay',
                              style: AppTextStyles.transferLabel.copyWith(
                                fontSize: 12.5,
                                color: Colors.white.withOpacity(0.84),
                                fontWeight: FontWeight.w400,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ],
                        ),
                      ),
                      GestureDetector(
                        onTap: () => _showNotice('Point camera at any UPI QR code'),
                        child: Container(
                          width: 28,
                          height: 28,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            border: Border.all(color: Colors.white.withOpacity(0.9), width: 1.6),
                          ),
                          alignment: Alignment.center,
                          child: const Text(
                            '?',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                              height: 1.0,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                // Spacer matching the centered scan cutout (tap to preview Pay screen)
                const Spacer(flex: 7),
                GestureDetector(
                  onTap: () => _openPayWithQr('upi://pay?pa=balkrishan@upi&pn=BALKRISHAN%20THAKUR'),
                  behavior: HitTestBehavior.opaque,
                  child: SizedBox(height: scanBoxSize, width: scanBoxSize),
                ),
                const SizedBox(height: 34),

                // Upload QR & Torch buttons
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    _ScannerActionButton(
                      icon: Icons.photo_library_outlined,
                      label: 'Upload QR',
                      onTap: () => _openPayWithQr('upi://pay?pa=balkrishan@upi&pn=BALKRISHAN%20THAKUR'),
                    ),
                    const SizedBox(width: 52),
                    _ScannerActionButton(
                      icon: _torchOn ? Icons.flashlight_on_rounded : Icons.flashlight_off_outlined,
                      label: 'Torch',
                      active: _torchOn,
                      onTap: () => setState(() => _torchOn = !_torchOn),
                    ),
                  ],
                ),

                const Spacer(flex: 3),

                // Cashback promo line
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 28),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const _WhitePercentBadge(size: 24),
                      const SizedBox(width: 12),
                      Flexible(
                        child: Text(
                          'Assured cashback up to ₹100 on UPI\npayments*',
                          textAlign: TextAlign.center,
                          style: AppTextStyles.transferLabel.copyWith(
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                            height: 1.32,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                const Spacer(flex: 3),

                // Subtle bottom UPI mark
                Padding(
                  padding: EdgeInsets.only(bottom: bottomInset > 0 ? 12 : 20),
                  child: Text(
                    'MY PAY  |  UPI',
                    style: AppTextStyles.sectionTitle.copyWith(
                      fontSize: 14,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 1.6,
                      color: Colors.white.withOpacity(0.55),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ScannerActionButton extends StatelessWidget {
  const _ScannerActionButton({
    required this.icon,
    required this.label,
    required this.onTap,
    this.active = false,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final bool active;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 52,
            height: 52,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: active
                  ? AppColors.purpleGlowButton.withOpacity(0.85)
                  : Colors.white.withOpacity(0.22),
            ),
            alignment: Alignment.center,
            child: Icon(icon, color: Colors.white, size: 24),
          ),
          const SizedBox(height: 8),
          Text(
            label,
            style: AppTextStyles.transferLabel.copyWith(fontSize: 13),
          ),
        ],
      ),
    );
  }
}

class _WhitePercentBadge extends StatelessWidget {
  const _WhitePercentBadge({this.size = 24});
  final double size;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: const BoxDecoration(
        color: Colors.white,
        shape: BoxShape.circle,
      ),
      alignment: Alignment.center,
      child: Text(
        '%',
        style: TextStyle(
          color: const Color(0xFF4A4B47),
          fontSize: size * 0.56,
          fontWeight: FontWeight.w900,
          height: 1.0,
        ),
      ),
    );
  }
}

class _ScannerOverlayPainter extends CustomPainter {
  _ScannerOverlayPainter({
    required this.boxSize,
    required this.centerYOffset,
    required this.torchOn,
  });

  final double boxSize;
  final double centerYOffset;
  final bool torchOn;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2 + centerYOffset);
    final holeRect = Rect.fromCenter(center: center, width: boxSize, height: boxSize);
    final holeRRect = RRect.fromRectAndRadius(holeRect, const Radius.circular(20));

    // Scrim outside the scan cutout
    final outer = Path()..addRect(Offset.zero & size);
    final hole = Path()..addRRect(holeRRect);
    final scrim = Path.combine(PathOperation.difference, outer, hole);

    canvas.drawPath(
      scrim,
      Paint()..color = Colors.black.withOpacity(torchOn ? 0.30 : 0.45),
    );

    // 4 purple corner brackets inside the cutout
    final inset = holeRect.deflate(18);
    const cornerLen = 40.0;
    const radius = 14.0;
    final bracketPaint = Paint()
      ..color = const Color(0xFF8E2BFF)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 4.0
      ..strokeCap = StrokeCap.round;

    // Top-left
    canvas.drawPath(
      Path()
        ..moveTo(inset.left, inset.top + cornerLen)
        ..lineTo(inset.left, inset.top + radius)
        ..quadraticBezierTo(inset.left, inset.top, inset.left + radius, inset.top)
        ..lineTo(inset.left + cornerLen, inset.top),
      bracketPaint,
    );
    // Top-right
    canvas.drawPath(
      Path()
        ..moveTo(inset.right - cornerLen, inset.top)
        ..lineTo(inset.right - radius, inset.top)
        ..quadraticBezierTo(inset.right, inset.top, inset.right, inset.top + radius)
        ..lineTo(inset.right, inset.top + cornerLen),
      bracketPaint,
    );
    // Bottom-left
    canvas.drawPath(
      Path()
        ..moveTo(inset.left, inset.bottom - cornerLen)
        ..lineTo(inset.left, inset.bottom - radius)
        ..quadraticBezierTo(inset.left, inset.bottom, inset.left + radius, inset.bottom)
        ..lineTo(inset.left + cornerLen, inset.bottom),
      bracketPaint,
    );
    // Bottom-right
    canvas.drawPath(
      Path()
        ..moveTo(inset.right - cornerLen, inset.bottom)
        ..lineTo(inset.right - radius, inset.bottom)
        ..quadraticBezierTo(inset.right, inset.bottom, inset.right, inset.bottom - radius)
        ..lineTo(inset.right, inset.bottom - cornerLen),
      bracketPaint,
    );
  }

  @override
  bool shouldRepaint(covariant _ScannerOverlayPainter oldDelegate) =>
      oldDelegate.boxSize != boxSize || oldDelegate.torchOn != torchOn;
}
