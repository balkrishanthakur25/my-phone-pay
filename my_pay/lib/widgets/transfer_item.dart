import 'package:flutter/material.dart';
import '../theme/app_colors.dart';
import '../theme/app_text_styles.dart';
import 'custom_icons.dart';

/// 56dp glossy purple circular action button with 2-line centered label and optional "Offers" tag.
class TransferItem extends StatelessWidget {
  const TransferItem({
    super.key,
    required this.label,
    required this.iconType,
    this.showOffersBadge = false,
    this.onTap,
  });

  final String label;
  final TransferIconType iconType;
  final bool showOffersBadge;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        behavior: HitTestBehavior.opaque,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Stack(
              clipBehavior: Clip.none,
              alignment: Alignment.topCenter,
              children: [
                Container(
                  width: 56,
                  height: 56,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: const RadialGradient(
                      center: Alignment(-0.35, -0.35),
                      radius: 0.9,
                      colors: [
                        AppColors.purpleRadialLight,
                        AppColors.purpleBase,
                        AppColors.purpleRadialDark,
                      ],
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.purpleBase.withOpacity(0.32),
                        blurRadius: 10,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  alignment: Alignment.center,
                  child: TransferGlyph(type: iconType, size: 30),
                ),
                if (showOffersBadge)
                  Positioned(
                    top: -7,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                      decoration: BoxDecoration(
                        color: AppColors.offerBadgeOrange,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text('Offers', style: AppTextStyles.offerTag),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 9),
            Text(
              label,
              style: AppTextStyles.transferLabel,
              textAlign: TextAlign.center,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
      ),
    );
  }
}
