import 'package:flutter/material.dart';
import '../theme/app_colors.dart';
import '../theme/app_text_styles.dart';
import 'custom_icons.dart';

/// Horizontally scrollable green offer chip (height 50dp, radius 14dp).
class OfferChip extends StatelessWidget {
  const OfferChip({
    super.key,
    required this.text,
    required this.iconType,
    this.onTap,
  });

  final String text;
  final OfferIconType iconType;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.offerChipBg,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          height: 50,
          padding: const EdgeInsets.symmetric(horizontal: 14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppColors.offerChipBorder, width: 1),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              OfferChipGlyph(type: iconType, size: 24),
              const SizedBox(width: 10),
              Text(text, style: AppTextStyles.offerChipText),
            ],
          ),
        ),
      ),
    );
  }
}
