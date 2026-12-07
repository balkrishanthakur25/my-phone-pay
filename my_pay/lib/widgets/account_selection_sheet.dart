import 'package:flutter/material.dart';
import '../theme/app_colors.dart';
import '../theme/app_text_styles.dart';

/// 4th Screen: Dark bottom sheet for selecting a bank account / payment method,
/// complete with floating circular '×' close button above the sheet.
Future<String?> showAccountSelectionSheet({
  required BuildContext context,
  required String formattedAmount,
  required VoidCallback onPayConfirmed,
}) {
  return showModalBottomSheet<String>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    barrierColor: Colors.black.withOpacity(0.68),
    builder: (sheetContext) => _AccountSelectionSheet(
      formattedAmount: formattedAmount,
      onClose: () => Navigator.of(sheetContext).pop(),
      onPay: () {
        Navigator.of(sheetContext).pop('selected');
        onPayConfirmed();
      },
    ),
  );
}

class _AccountSelectionSheet extends StatefulWidget {
  const _AccountSelectionSheet({
    required this.formattedAmount,
    required this.onClose,
    required this.onPay,
  });

  final String formattedAmount;
  final VoidCallback onClose;
  final VoidCallback onPay;

  @override
  State<_AccountSelectionSheet> createState() => _AccountSelectionSheetState();
}

class _AccountSelectionSheetState extends State<_AccountSelectionSheet> {
  int _selectedIndex = 0;

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.paddingOf(context).bottom;

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        // Floating circular '×' button above the sheet
        GestureDetector(
          onTap: widget.onClose,
          child: Container(
            width: 38,
            height: 38,
            decoration: const BoxDecoration(
              color: Color(0xFF2C2C2E),
              shape: BoxShape.circle,
            ),
            alignment: Alignment.center,
            child: const Icon(Icons.close_rounded, color: Colors.white, size: 20),
          ),
        ),
        const SizedBox(height: 12),

        // Main Sheet
        Container(
          width: double.infinity,
          decoration: const BoxDecoration(
            color: Color(0xFF19191B),
            borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
          ),
          padding: EdgeInsets.only(bottom: bottomInset > 0 ? bottomInset : 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Total Payable Header
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 18, 20, 16),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Total Payable',
                      style: AppTextStyles.sectionTitle.copyWith(fontSize: 15.5),
                    ),
                    Text(
                      '₹${widget.formattedAmount}',
                      style: AppTextStyles.bannerHeadline.copyWith(
                        fontSize: 22,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
              ),
              const Divider(height: 1, thickness: 1, color: Color(0xFF262629)),

              // Recommended section
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
                child: Text(
                  'Recommended',
                  style: AppTextStyles.transferLabel.copyWith(
                    fontSize: 13,
                    color: const Color(0xFFA0A0A5),
                  ),
                ),
              ),

              InkWell(
                onTap: () => setState(() => _selectedIndex = 0),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 10, 20, 16),
                  child: Row(
                    children: [
                      // Clean blue bank emblem on white circle
                      Container(
                        width: 38,
                        height: 38,
                        decoration: const BoxDecoration(
                          color: Colors.white,
                          shape: BoxShape.circle,
                        ),
                        alignment: Alignment.center,
                        child: CustomPaint(
                          size: const Size(24, 24),
                          painter: _BankEmblemPainter(),
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Aman Thakur',
                              style: AppTextStyles.transferLabel.copyWith(
                                fontSize: 15,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Row(
                              children: [
                                Text(
                                  '•••• 4235',
                                  style: AppTextStyles.transferLabel.copyWith(
                                    fontSize: 13,
                                    color: const Color(0xFFA0A0A5),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1.5),
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(4),
                                    border: Border.all(color: const Color(0xFF55555A), width: 1),
                                  ),
                                  child: Text(
                                    'UPI',
                                    style: AppTextStyles.offerTag.copyWith(
                                      fontSize: 9.5,
                                      fontStyle: FontStyle.italic,
                                      color: const Color(0xFFD0D0D5),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      Text(
                        '₹${widget.formattedAmount}',
                        style: AppTextStyles.transferLabel.copyWith(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Container(
                        width: 22,
                        height: 22,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: _selectedIndex == 0 ? const Color(0xFF19B854) : Colors.transparent,
                          border: _selectedIndex == 0
                              ? null
                              : Border.all(color: const Color(0xFF5A5A60), width: 1.5),
                        ),
                        child: _selectedIndex == 0
                            ? const Icon(Icons.check_rounded, color: Colors.black, size: 15)
                            : null,
                      ),
                    ],
                  ),
                ),
              ),

              const Divider(height: 1, thickness: 1, color: Color(0xFF262629)),

              // Add Payment Method section
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
                child: Text(
                  'Add Payment Method',
                  style: AppTextStyles.transferLabel.copyWith(
                    fontSize: 13,
                    color: const Color(0xFFA0A0A5),
                  ),
                ),
              ),

              _AddMethodTile(
                icon: Icons.account_balance_outlined,
                label: 'Add Bank Account',
                onTap: () {},
              ),
              _AddMethodTile(
                icon: Icons.payments_outlined,
                label: 'Add credit line on UPI',
                onTap: () {},
              ),

              const SizedBox(height: 8),
              const Divider(height: 1, thickness: 1, color: Color(0xFF262629)),

              // Bottom purple "Pay ₹X" button
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 4),
                child: Material(
                  color: AppColors.purpleGlowButton,
                  borderRadius: BorderRadius.circular(10),
                  child: InkWell(
                    onTap: widget.onPay,
                    borderRadius: BorderRadius.circular(10),
                    child: Container(
                      width: double.infinity,
                      height: 50,
                      alignment: Alignment.center,
                      child: Text(
                        'Pay ₹${widget.formattedAmount}',
                        style: AppTextStyles.sectionTitle.copyWith(fontSize: 16),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _AddMethodTile extends StatelessWidget {
  const _AddMethodTile({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 13),
        child: Row(
          children: [
            Icon(icon, color: Colors.white, size: 22),
            const SizedBox(width: 16),
            Expanded(
              child: Text(
                label,
                style: AppTextStyles.transferLabel.copyWith(fontSize: 14.5),
              ),
            ),
            const Icon(Icons.chevron_right_rounded, color: Color(0xFF7A7A80), size: 22),
          ],
        ),
      ),
    );
  }
}

class _BankEmblemPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final c = Offset(size.width / 2, size.height / 2);
    final r = size.width * 0.44;
    canvas.drawCircle(c, r, Paint()..color = const Color(0xFF1967D2));
    canvas.drawCircle(c, r * 0.28, Paint()..color = Colors.white);
    canvas.drawRect(
      Rect.fromLTWH(c.dx - r * 0.11, c.dy, r * 0.22, r * 0.95),
      Paint()..color = Colors.white,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
