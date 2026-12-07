import 'package:flutter/material.dart';
import '../theme/app_colors.dart';
import '../theme/app_text_styles.dart';
import 'custom_icons.dart';

/// Top 232dp gradient banner with user avatar + QR badge, help icon,
/// headline, "Activate Now" pill CTA, and half-circle speedometer gauge.
class HeaderBanner extends StatelessWidget {
  const HeaderBanner({
    super.key,
    this.onAvatarTap,
    this.onHelpTap,
    this.onActivateTap,
  });

  final VoidCallback? onAvatarTap;
  final VoidCallback? onHelpTap;
  final VoidCallback? onActivateTap;

  @override
  Widget build(BuildContext context) {
    final topInset = MediaQuery.paddingOf(context).top;
    return Container(
      width: double.infinity,
      height: 232 + topInset,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [AppColors.bannerStart, Color(0xFF1576CE), AppColors.bannerEnd],
        ),
      ),
      padding: EdgeInsets.fromLTRB(20, topInset + 10, 20, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Top action bar: Yellow 'A' avatar with QR badge + Help '?' icon
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              GestureDetector(
                onTap: onAvatarTap,
                child: SizedBox(
                  width: 38,
                  height: 36,
                  child: Stack(
                    clipBehavior: Clip.none,
                    children: [
                      Container(
                        width: 32,
                        height: 32,
                        decoration: const BoxDecoration(
                          color: AppColors.avatarYellow,
                          shape: BoxShape.circle,
                        ),
                        alignment: Alignment.center,
                        child: Text(
                          'A',
                          style: AppTextStyles.sectionTitle.copyWith(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      Positioned(
                        right: 0,
                        bottom: 0,
                        child: Container(
                          width: 15,
                          height: 15,
                          decoration: BoxDecoration(
                            color: Colors.black,
                            shape: BoxShape.circle,
                            border: Border.all(color: Colors.white, width: 1.2),
                          ),
                          padding: const EdgeInsets.all(2.5),
                          child: const QrScanGlyph(size: 8, color: Colors.white),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              GestureDetector(
                onTap: onHelpTap,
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
          const Spacer(),
          // Main row: Left headline + CTA, Right speedometer + sparkles
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(
                flex: 11,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'Unlock daily\nCredit Score\nrefreshes',
                      style: AppTextStyles.bannerHeadline,
                      maxLines: 3,
                    ),
                    const SizedBox(height: 14),
                    Material(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(20),
                      child: InkWell(
                        onTap: onActivateTap,
                        borderRadius: BorderRadius.circular(20),
                        child: Container(
                          width: 122,
                          height: 34,
                          alignment: Alignment.center,
                          child: Text('Activate Now', style: AppTextStyles.activateButton),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Flexible(
                flex: 10,
                child: Stack(
                  clipBehavior: Clip.none,
                  alignment: Alignment.bottomRight,
                  children: [
                    const Padding(
                      padding: EdgeInsets.only(top: 12),
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: CreditScoreGauge(width: 164, height: 106),
                      ),
                    ),
                    const Positioned(
                      top: -4,
                      right: -2,
                      child: BannerSparkles(size: 30),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
