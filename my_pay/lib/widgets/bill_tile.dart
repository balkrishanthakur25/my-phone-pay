import 'package:flutter/material.dart';
import '../theme/app_colors.dart';
import '../theme/app_text_styles.dart';
import 'custom_icons.dart';

/// 72x72dp dark rounded square tile with 3D bill icon and centered 2-line label.
class BillTile extends StatelessWidget {
  const BillTile({
    super.key,
    required this.label,
    required this.iconType,
    this.onTap,
  });

  final String label;
  final BillIconType iconType;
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
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                color: AppColors.cardBg,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AppColors.cardBorder, width: 1),
              ),
              alignment: Alignment.center,
              child: BillTileGlyph(type: iconType, size: 40),
            ),
            const SizedBox(height: 8),
            Text(
              label,
              style: AppTextStyles.billLabel,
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
