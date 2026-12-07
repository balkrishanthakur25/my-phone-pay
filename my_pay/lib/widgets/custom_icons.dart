import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../theme/app_colors.dart';

/// Half-circle credit score speedometer with 3D chrome bezel, glossy segments, and navy needle.
class CreditScoreGauge extends StatelessWidget {
  const CreditScoreGauge({super.key, this.width = 180, this.height = 116});

  final double width;
  final double height;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: Size(width, height),
      painter: _CreditScoreGaugePainter(),
    );
  }
}

class _CreditScoreGaugePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width * 0.50, size.height * 0.88);
    final outerRadius = math.min(size.width * 0.46, size.height * 0.78);
    final arcWidth = outerRadius * 0.36;
    final midRadius = outerRadius - arcWidth * 0.52;

    // Drop shadow under gauge
    canvas.drawArc(
      Rect.fromCircle(center: center.translate(0, 4), radius: outerRadius),
      math.pi * 0.94,
      math.pi * 1.12,
      false,
      Paint()
        ..color = Colors.black.withOpacity(0.32)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 8)
        ..style = PaintingStyle.stroke
        ..strokeWidth = arcWidth * 1.05,
    );

    // Metallic chrome outer bezel
    final bezelRect = Rect.fromCircle(center: center, radius: outerRadius);
    canvas.drawArc(
      bezelRect,
      math.pi * 0.94,
      math.pi * 1.12,
      false,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = arcWidth * 1.24
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Color(0xFFFFFFFF),
            Color(0xFFD6DEE8),
            Color(0xFF7B8796),
            Color(0xFFF3F7FB),
            Color(0xFF5D6876),
          ],
        ).createShader(bezelRect),
    );

    // Dark recessed inner rim
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: outerRadius - arcWidth * 0.55),
      math.pi * 0.95,
      math.pi * 1.10,
      false,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3
        ..color = const Color(0xFF1A2536),
    );

    // 4 glossy segments (Red, Orange, Light Green, Deep Green)
    final segRect = Rect.fromCircle(center: center, radius: midRadius);
    const segments = [
      (start: math.pi * 0.95, sweep: math.pi * 0.30, c1: Color(0xFFEA2C20), c2: Color(0xFFA7120B)),
      (start: math.pi * 1.26, sweep: math.pi * 0.24, c1: Color(0xFFFFB01F), c2: Color(0xFFDA7406)),
      (start: math.pi * 1.51, sweep: math.pi * 0.25, c1: Color(0xFF9EE43E), c2: Color(0xFF66B31E)),
      (start: math.pi * 1.77, sweep: math.pi * 0.28, c1: Color(0xFF33B958), c2: Color(0xFF0C7836)),
    ];

    for (final seg in segments) {
      canvas.drawArc(
        segRect,
        seg.start,
        seg.sweep,
        false,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = arcWidth * 0.84
          ..shader = LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [seg.c1, seg.c2],
          ).createShader(segRect),
      );
    }

    // Top specular glass highlight across segments
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: midRadius + arcWidth * 0.17),
      math.pi * 0.98,
      math.pi * 1.04,
      false,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = arcWidth * 0.22
        ..color = Colors.white.withOpacity(0.26),
    );

    // Navy needle
    const needleAngle = -math.pi * 0.24;
    final needleLength = midRadius * 1.02;
    final tip = Offset(
      center.dx + math.cos(needleAngle) * needleLength,
      center.dy + math.sin(needleAngle) * needleLength,
    );
    final perpAngle = needleAngle + math.pi / 2;
    const baseHalf = 4.8;
    final p1 = Offset(
      center.dx + math.cos(perpAngle) * baseHalf,
      center.dy + math.sin(perpAngle) * baseHalf,
    );
    final p2 = Offset(
      center.dx - math.cos(perpAngle) * baseHalf,
      center.dy - math.sin(perpAngle) * baseHalf,
    );

    final needlePath = Path()
      ..moveTo(p1.dx, p1.dy)
      ..lineTo(tip.dx, tip.dy)
      ..lineTo(p2.dx, p2.dy)
      ..close();

    canvas.drawPath(
      needlePath.shift(const Offset(1.5, 2.5)),
      Paint()..color = Colors.black.withOpacity(0.35),
    );
    canvas.drawPath(
      needlePath,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF2B4D85), Color(0xFF0E1F3D)],
        ).createShader(Rect.fromPoints(center, tip)),
    );

    // Pivot cap
    canvas.drawCircle(center, 8.0, Paint()..color = const Color(0xFF0F1E3A));
    canvas.drawCircle(
      center,
      5.4,
      Paint()
        ..shader = const RadialGradient(
          center: Alignment(-0.35, -0.35),
          colors: [Color(0xFFFFFFFF), Color(0xFFA6B8CE)],
        ).createShader(Rect.fromCircle(center: center, radius: 5.4)),
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

/// Decorative 4-point sparkles used in the header banner.
class BannerSparkles extends StatelessWidget {
  const BannerSparkles({super.key, this.size = 34});

  final double size;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(size: Size(size, size), painter: _SparklesPainter());
  }
}

class _SparklesPainter extends CustomPainter {
  void _drawStar(Canvas canvas, Offset c, double r, Color color) {
    final path = Path()
      ..moveTo(c.dx, c.dy - r)
      ..quadraticBezierTo(c.dx, c.dy, c.dx + r, c.dy)
      ..quadraticBezierTo(c.dx, c.dy, c.dx, c.dy + r)
      ..quadraticBezierTo(c.dx, c.dy, c.dx - r, c.dy)
      ..quadraticBezierTo(c.dx, c.dy, c.dx, c.dy - r)
      ..close();
    canvas.drawPath(path, Paint()..color = color);
  }

  @override
  void paint(Canvas canvas, Size size) {
    _drawStar(canvas, Offset(size.width * 0.65, size.height * 0.36), size.width * 0.35, const Color(0xFF8EF4FF).withOpacity(0.95));
    _drawStar(canvas, Offset(size.width * 0.24, size.height * 0.64), size.width * 0.20, Colors.white.withOpacity(0.88));
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

enum TransferIconType { mobile, bank, wallet, balance }

/// Lavender 3D-styled glyph for the 4 Money Transfer circles.
class TransferGlyph extends StatelessWidget {
  const TransferGlyph({super.key, required this.type, this.size = 38});

  final TransferIconType type;
  final double size;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: Size(size, size),
      painter: _TransferGlyphPainter(type),
    );
  }
}

class _TransferGlyphPainter extends CustomPainter {
  _TransferGlyphPainter(this.type);
  final TransferIconType type;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final frontLight = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [Color(0xFFFFFFFF), AppColors.purpleGlyph, Color(0xFFCBB0FA)],
      ).createShader(Offset.zero & size);
    final sideShade = Paint()..color = const Color(0xFFB591F5);
    final deepPurple = Paint()..color = const Color(0xFF6014C9);

    switch (type) {
      case TransferIconType.mobile:
        // 3D tilted smartphone body
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.20, h * 0.14, w * 0.62, h * 0.78), Radius.circular(w * 0.14)),
          sideShade,
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.17, h * 0.10, w * 0.60, h * 0.78), Radius.circular(w * 0.14)),
          frontLight,
        );
        // Inner screen
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.23, h * 0.20, w * 0.48, h * 0.56), Radius.circular(w * 0.08)),
          Paint()..color = const Color(0xFFF6EEFF),
        );
        // Curved handset icon
        final phoneCall = Path()
          ..moveTo(w * 0.38, h * 0.37)
          ..quadraticBezierTo(w * 0.35, h * 0.55, w * 0.55, h * 0.62)
          ..lineTo(w * 0.59, h * 0.56)
          ..lineTo(w * 0.53, h * 0.52)
          ..quadraticBezierTo(w * 0.46, h * 0.50, w * 0.45, h * 0.41)
          ..lineTo(w * 0.49, h * 0.37)
          ..lineTo(w * 0.43, h * 0.32)
          ..close();
        canvas.drawPath(phoneCall, deepPurple);

      case TransferIconType.bank:
        // 3D pediment roof
        final roof = Path()
          ..moveTo(w * 0.50, h * 0.14)
          ..lineTo(w * 0.88, h * 0.34)
          ..lineTo(w * 0.12, h * 0.34)
          ..close();
        canvas.drawPath(roof, frontLight);
        // Architrave
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.14, h * 0.34, w * 0.72, h * 0.09), Radius.circular(w * 0.03)),
          sideShade,
        );
        // 3 columns
        for (final x in [0.22, 0.45, 0.68]) {
          canvas.drawRRect(
            RRect.fromRectAndRadius(Rect.fromLTWH(w * x, h * 0.45, w * 0.10, h * 0.30), Radius.circular(w * 0.025)),
            frontLight,
          );
        }
        // 2-stepped base
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.15, h * 0.75, w * 0.70, h * 0.07), Radius.circular(w * 0.025)),
          sideShade,
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.10, h * 0.82, w * 0.80, h * 0.08), Radius.circular(w * 0.03)),
          frontLight,
        );

      case TransferIconType.wallet:
        // Peeking ₹ note
        canvas.save();
        canvas.translate(w * 0.46, h * 0.28);
        canvas.rotate(-0.14);
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromCenter(center: Offset.zero, width: w * 0.46, height: h * 0.28), Radius.circular(w * 0.06)),
          sideShade,
        );
        final noteTp = TextPainter(
          text: TextSpan(text: '₹', style: TextStyle(color: deepPurple.color, fontSize: w * 0.18, fontWeight: FontWeight.w800)),
          textDirection: TextDirection.ltr,
        )..layout();
        noteTp.paint(canvas, Offset(-noteTp.width * 0.6, -noteTp.height * 0.65));
        canvas.restore();

        // Wallet body
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.14, h * 0.30, w * 0.68, h * 0.56), Radius.circular(w * 0.14)),
          frontLight,
        );
        // Strap clasp
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.56, h * 0.46, w * 0.30, h * 0.22), Radius.circular(w * 0.11)),
          sideShade,
        );
        canvas.drawCircle(Offset(w * 0.66, h * 0.57), w * 0.048, deepPurple);

      case TransferIconType.balance:
        // Rounded-top shield / tablet
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.22, h * 0.16, w * 0.58, h * 0.72), Radius.circular(w * 0.16)),
          sideShade,
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.19, h * 0.12, w * 0.58, h * 0.72), Radius.circular(w * 0.16)),
          frontLight,
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.27, h * 0.23, w * 0.42, h * 0.50), Radius.circular(w * 0.08)),
          Paint()..color = const Color(0xFFF6EEFF),
        );
        final tp = TextPainter(
          text: TextSpan(text: '₹', style: TextStyle(color: deepPurple.color, fontSize: w * 0.36, fontWeight: FontWeight.w800)),
          textDirection: TextDirection.ltr,
        )..layout();
        tp.paint(canvas, Offset(w * 0.48 - tp.width / 2, h * 0.48 - tp.height / 2));
    }
  }

  @override
  bool shouldRepaint(covariant _TransferGlyphPainter oldDelegate) => oldDelegate.type != type;
}

enum OfferIconType { cashbackPercent, mutualFund }

/// Glossy green icons for the OfferChip strip.
class OfferChipGlyph extends StatelessWidget {
  const OfferChipGlyph({super.key, required this.type, this.size = 24});

  final OfferIconType type;
  final double size;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(size: Size(size, size), painter: _OfferChipGlyphPainter(type));
  }
}

class _OfferChipGlyphPainter extends CustomPainter {
  _OfferChipGlyphPainter(this.type);
  final OfferIconType type;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final c = Offset(w / 2, h / 2);

    if (type == OfferIconType.cashbackPercent) {
      final badgePaint = Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF34DF8A), Color(0xFF0E9F58)],
        ).createShader(Offset.zero & size);
      final path = Path();
      const teeth = 10;
      for (int i = 0; i < teeth * 2; i++) {
        final r = i.isEven ? w * 0.48 : w * 0.39;
        final a = (i * math.pi) / teeth;
        final pt = Offset(c.dx + math.cos(a) * r, c.dy + math.sin(a) * r);
        if (i == 0) path.moveTo(pt.dx, pt.dy); else path.lineTo(pt.dx, pt.dy);
      }
      path.close();
      canvas.drawPath(path, badgePaint);
      final tp = TextPainter(
        text: TextSpan(text: '%', style: TextStyle(color: Colors.white, fontSize: w * 0.44, fontWeight: FontWeight.w800)),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset((w - tp.width) / 2, (h - tp.height) / 2));
    } else {
      canvas.save();
      canvas.translate(c.dx, c.dy);
      canvas.rotate(-0.20);
      canvas.drawRRect(
        RRect.fromRectAndRadius(Rect.fromCenter(center: Offset.zero, width: w * 0.72, height: h * 0.46), const Radius.circular(3)),
        Paint()..color = const Color(0xFF14B86A),
      );
      canvas.rotate(0.32);
      canvas.drawRRect(
        RRect.fromRectAndRadius(Rect.fromCenter(center: const Offset(2, 2), width: w * 0.72, height: h * 0.46), const Radius.circular(3)),
        Paint()..color = const Color(0xFF34DF8A),
      );
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(covariant _OfferChipGlyphPainter oldDelegate) => oldDelegate.type != type;
}

enum BillIconType { mobileRecharge, tuitionFees, electricityBill, loanRepayment }

/// Soft 3D glossy icons for Recharge & Bills tiles.
class BillTileGlyph extends StatelessWidget {
  const BillTileGlyph({super.key, required this.type, this.size = 44});

  final BillIconType type;
  final double size;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(size: Size(size, size), painter: _BillTileGlyphPainter(type));
  }
}

class _BillTileGlyphPainter extends CustomPainter {
  _BillTileGlyphPainter(this.type);
  final BillIconType type;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;

    switch (type) {
      case BillIconType.mobileRecharge:
        // Silver-blue 3D side edge
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.24, h * 0.12, w * 0.50, h * 0.78), Radius.circular(w * 0.10)),
          Paint()..color = const Color(0xFF7CA7D9),
        );
        // Phone front
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.28, h * 0.10, w * 0.48, h * 0.78), Radius.circular(w * 0.10)),
          Paint()
            ..shader = const LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [Color(0xFF5FAEF8), Color(0xFF235FA8)],
            ).createShader(Offset.zero & size),
        );
        // Dark screen
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.33, h * 0.18, w * 0.38, h * 0.60), Radius.circular(w * 0.05)),
          Paint()..color = const Color(0xFF173D6E),
        );
        // Gold lightning bolt
        final bolt = Path()
          ..moveTo(w * 0.54, h * 0.29)
          ..lineTo(w * 0.42, h * 0.49)
          ..lineTo(w * 0.51, h * 0.49)
          ..lineTo(w * 0.47, h * 0.68)
          ..lineTo(w * 0.60, h * 0.46)
          ..lineTo(w * 0.51, h * 0.46)
          ..close();
        canvas.drawPath(bolt, Paint()..color = const Color(0xFFFFB020));

      case BillIconType.tuitionFees:
        // Orange book cover
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.10, h * 0.26, w * 0.80, h * 0.54), Radius.circular(w * 0.06)),
          Paint()..color = const Color(0xFFFF6D2D),
        );
        // White open pages
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.14, h * 0.20, w * 0.35, h * 0.54), Radius.circular(w * 0.04)),
          Paint()..color = const Color(0xFFF9FAFB),
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.51, h * 0.20, w * 0.35, h * 0.54), Radius.circular(w * 0.04)),
          Paint()..color = const Color(0xFFE6E9EF),
        );
        // Tilted red pencil
        canvas.save();
        canvas.translate(w * 0.72, h * 0.42);
        canvas.rotate(0.42);
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromCenter(center: Offset.zero, width: w * 0.13, height: h * 0.58), const Radius.circular(3)),
          Paint()..color = const Color(0xFFE53935),
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromCenter(center: Offset(0, -h * 0.20), width: w * 0.13, height: h * 0.10), const Radius.circular(2)),
          Paint()..color = Colors.white,
        );
        canvas.restore();

      case BillIconType.electricityBill:
        // Glowing orange bulb
        canvas.drawCircle(
          Offset(w * 0.50, h * 0.36),
          w * 0.25,
          Paint()
            ..shader = const RadialGradient(
              center: Alignment(-0.3, -0.3),
              colors: [Color(0xFFFFD54F), Color(0xFFFF7A18)],
            ).createShader(Rect.fromCircle(center: Offset(w * 0.50, h * 0.36), radius: w * 0.25)),
        );
        // Silver screw ridges
        for (int i = 0; i < 3; i++) {
          canvas.drawRRect(
            RRect.fromRectAndRadius(
              Rect.fromLTWH(w * 0.38, h * (0.58 + i * 0.065), w * 0.24, h * 0.05),
              const Radius.circular(3),
            ),
            Paint()..color = i.isEven ? const Color(0xFFB0BEC5) : const Color(0xFF90A4AE),
          );
        }
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.42, h * 0.78, w * 0.16, h * 0.08), const Radius.circular(3)),
          Paint()..color = const Color(0xFF607D8B),
        );
        // Filament
        canvas.drawArc(
          Rect.fromCenter(center: Offset(w * 0.50, h * 0.36), width: w * 0.19, height: h * 0.14),
          0,
          math.pi,
          false,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2.2
            ..color = Colors.white.withOpacity(0.9),
        );

      case BillIconType.loanRepayment:
        // Tied money bag
        canvas.drawOval(
          Rect.fromLTWH(w * 0.12, h * 0.32, w * 0.58, h * 0.54),
          Paint()
            ..shader = const LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [Color(0xFFD9842A), Color(0xFF8E480E)],
            ).createShader(Offset.zero & size),
        );
        canvas.drawPath(
          Path()
            ..moveTo(w * 0.28, h * 0.14)
            ..lineTo(w * 0.54, h * 0.14)
            ..lineTo(w * 0.47, h * 0.32)
            ..lineTo(w * 0.35, h * 0.32)
            ..close(),
          Paint()..color = const Color(0xFFE6993E),
        );
        // Calendar "31"
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.44, h * 0.44, w * 0.44, h * 0.42), const Radius.circular(5)),
          Paint()..color = Colors.white,
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.44, h * 0.44, w * 0.44, h * 0.13), const Radius.circular(4)),
          Paint()..color = const Color(0xFF2196F3),
        );
        final tp = TextPainter(
          text: TextSpan(
            text: '31',
            style: TextStyle(color: const Color(0xFF1A1A1A), fontSize: w * 0.21, fontWeight: FontWeight.w800),
          ),
          textDirection: TextDirection.ltr,
        )..layout();
        tp.paint(canvas, Offset(w * 0.66 - tp.width / 2, h * 0.70 - tp.height / 2));
    }
  }

  @override
  bool shouldRepaint(covariant _BillTileGlyphPainter oldDelegate) => oldDelegate.type != type;
}

/// Red SIM card icon for the Jio promo card.
class SimCardGlyph extends StatelessWidget {
  const SimCardGlyph({super.key, this.size = 28});

  final double size;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(size: Size(size * 0.85, size), painter: _SimCardPainter());
  }
}

class _SimCardPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final path = Path()
      ..moveTo(w * 0.26, 0)
      ..lineTo(w, 0)
      ..lineTo(w, h)
      ..lineTo(0, h)
      ..lineTo(0, h * 0.24)
      ..close();
    canvas.drawPath(
      path,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFFFF3B30), Color(0xFFC61A14)],
        ).createShader(Offset.zero & size),
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.22, h * 0.42, w * 0.56, h * 0.40), const Radius.circular(3)),
      Paint()..color = const Color(0xFFFFCA62),
    );
    final linePaint = Paint()
      ..color = const Color(0xFFC61A14).withOpacity(0.55)
      ..strokeWidth = 1;
    canvas.drawLine(Offset(w * 0.40, h * 0.42), Offset(w * 0.40, h * 0.82), linePaint);
    canvas.drawLine(Offset(w * 0.60, h * 0.42), Offset(w * 0.60, h * 0.82), linePaint);
    canvas.drawLine(Offset(w * 0.22, h * 0.62), Offset(w * 0.78, h * 0.62), linePaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

/// Clean QR scanner icon for the center bottom button & avatar badge.
class QrScanGlyph extends StatelessWidget {
  const QrScanGlyph({super.key, this.size = 24, this.color = Colors.white});

  final double size;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(size: Size(size, size), painter: _QrScanGlyphPainter(color));
  }
}

class _QrScanGlyphPainter extends CustomPainter {
  _QrScanGlyphPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final stroke = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = math.max(1.4, w * 0.085)
      ..strokeCap = StrokeCap.round;

    final corner = w * 0.22;
    canvas.drawPath(Path()..moveTo(0, corner)..lineTo(0, 0)..lineTo(corner, 0), stroke);
    canvas.drawPath(Path()..moveTo(w - corner, 0)..lineTo(w, 0)..lineTo(w, corner), stroke);
    canvas.drawPath(Path()..moveTo(0, h - corner)..lineTo(0, h)..lineTo(corner, h), stroke);
    canvas.drawPath(Path()..moveTo(w - corner, h)..lineTo(w, h)..lineTo(w, h - corner), stroke);

    final box = w * 0.22;
    final pad = w * 0.20;
    final boxPaint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = math.max(1.2, w * 0.075);
    canvas.drawRect(Rect.fromLTWH(pad, pad, box, box), boxPaint);
    canvas.drawRect(Rect.fromLTWH(w - pad - box, pad, box, box), boxPaint);
    canvas.drawRect(Rect.fromLTWH(pad, h - pad - box, box, box), boxPaint);
    canvas.drawRect(Rect.fromLTWH(w - pad - box * 0.8, h - pad - box * 0.8, box * 0.8, box * 0.8), Paint()..color = color);
  }

  @override
  bool shouldRepaint(covariant _QrScanGlyphPainter oldDelegate) => oldDelegate.color != color;
}
