import 'package:flutter/material.dart';
import '../theme/app_colors.dart';
import '../theme/app_text_styles.dart';
import 'custom_icons.dart';

/// Fixed dark bottom navigation bar with a raised 56dp glowing purple QR scan button.
class BottomNavBar extends StatelessWidget {
  const BottomNavBar({
    super.key,
    required this.selectedIndex,
    required this.onSelect,
    required this.onScanTap,
  });

  final int selectedIndex;
  final ValueChanged<int> onSelect;
  final VoidCallback onScanTap;

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    return Container(
      decoration: const BoxDecoration(
        color: AppColors.navBg,
        border: Border(top: BorderSide(color: AppColors.navBorder, width: 1)),
      ),
      padding: EdgeInsets.only(bottom: bottomInset),
      height: 66 + bottomInset,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          _NavItem(
            icon: Icons.home_rounded,
            label: 'Home',
            selected: selectedIndex == 0,
            onTap: () => onSelect(0),
          ),
          _NavItem(
            icon: Icons.search_rounded,
            label: 'Search',
            selected: selectedIndex == 1,
            onTap: () => onSelect(1),
          ),
          // Center raised 56dp QR scanner button with purple glow
          Expanded(
            child: Center(
              child: Transform.translate(
                offset: const Offset(0, -4),
                child: GestureDetector(
                  onTap: onScanTap,
                  child: Container(
                    width: 56,
                    height: 56,
                    decoration: BoxDecoration(
                      color: AppColors.purpleGlowButton,
                      shape: BoxShape.circle,
                      boxShadow: [
                        BoxShadow(
                          color: AppColors.purpleGlowButton.withOpacity(0.50),
                          blurRadius: 16,
                          spreadRadius: 1,
                          offset: const Offset(0, 3),
                        ),
                      ],
                    ),
                    alignment: Alignment.center,
                    child: const QrScanGlyph(size: 26, color: Colors.white),
                  ),
                ),
              ),
            ),
          ),
          _NavItem(
            icon: Icons.notifications_none_rounded,
            label: 'Alerts',
            selected: selectedIndex == 3,
            onTap: () => onSelect(3),
          ),
          _NavItem(
            icon: Icons.history_rounded,
            label: 'History',
            selected: selectedIndex == 4,
            onTap: () => onSelect(4),
          ),
        ],
      ),
    );
  }
}

class _NavItem extends StatelessWidget {
  const _NavItem({
    required this.icon,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = selected ? AppColors.textPrimary : AppColors.textSecondary;
    return Expanded(
      child: InkWell(
        onTap: onTap,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 26, color: color),
            const SizedBox(height: 3),
            Text(
              label,
              style: AppTextStyles.navLabel(selected: selected),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
      ),
    );
  }
}
