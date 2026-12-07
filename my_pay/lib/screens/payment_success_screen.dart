import 'dart:async';
import 'package:flutter/material.dart';
import '../theme/app_colors.dart';
import '../theme/app_text_styles.dart';

/// 7th Screen: Full-screen green "Payment Successful" splash that smoothly shrinks
/// while the classic PaymentResult card (Split Expense, View Details, Share Receipt,
/// Promo banners, and Done button) slides up from the bottom.
class PaymentSuccessScreen extends StatefulWidget {
  const PaymentSuccessScreen({
    super.key,
    required this.recipientName,
    required this.recipientDetail,
    required this.initials,
    required this.formattedAmount,
  });

  final String recipientName;
  final String recipientDetail;
  final String initials;
  final String formattedAmount;

  @override
  State<PaymentSuccessScreen> createState() => _PaymentSuccessScreenState();
}

class _PaymentSuccessScreenState extends State<PaymentSuccessScreen>
    with TickerProviderStateMixin {
  late final AnimationController _checkController;
  late final AnimationController _sheetController;
  late final Animation<Offset> _sheetSlide;
  late final Animation<double> _sheetFade;
  bool _expanded = false;
  Timer? _expandTimer;

  late final String _formattedDateTime;

  @override
  void initState() {
    super.initState();
    _formattedDateTime = _formatNow(DateTime.now());

    _checkController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 520),
    )..forward();

    _sheetController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 650),
    );
    _sheetSlide = Tween<Offset>(
      begin: const Offset(0, 0.35),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _sheetController, curve: Curves.easeOutCubic));

    _sheetFade = CurvedAnimation(parent: _sheetController, curve: Curves.easeOut);

    _expandTimer = Timer(const Duration(milliseconds: 900), () {
      if (!mounted) return;
      setState(() => _expanded = true);
      _sheetController.forward();
    });
  }

  @override
  void dispose() {
    _expandTimer?.cancel();
    _checkController.dispose();
    _sheetController.dispose();
    super.dispose();
  }

  String _formatNow(DateTime dt) {
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    final hour12 = dt.hour % 12 == 0 ? 12 : dt.hour % 12;
    final min = dt.minute.toString().padLeft(2, '0');
    final period = dt.hour >= 12 ? 'PM' : 'AM';
    return '${dt.day.toString().padLeft(2, '0')} ${months[dt.month - 1]} ${dt.year} at $hour12:$min $period';
  }

  @override
  Widget build(BuildContext context) {
    final topInset = MediaQuery.paddingOf(context).top;
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    final screenHeight = MediaQuery.sizeOf(context).height;

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) Navigator.of(context).popUntil((route) => route.isFirst);
      },
      child: Scaffold(
        backgroundColor: AppColors.scaffoldBg,
        body: Column(
          children: [
            // Green Success Header (starts full-screen, smoothly shrinks when card slides up)
            AnimatedContainer(
              duration: const Duration(milliseconds: 620),
              curve: Curves.easeOutCubic,
              width: double.infinity,
              height: _expanded ? (220 + topInset) : screenHeight,
              color: const Color(0xFF047B2B),
              padding: EdgeInsets.only(top: topInset),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  ScaleTransition(
                    scale: CurvedAnimation(
                      parent: _checkController,
                      curve: Curves.easeOutBack,
                    ),
                    child: Container(
                      width: 68,
                      height: 68,
                      decoration: const BoxDecoration(
                        color: Colors.white,
                        shape: BoxShape.circle,
                      ),
                      alignment: Alignment.center,
                      child: const Icon(
                        Icons.check_rounded,
                        color: Color(0xFF047B2B),
                        size: 42,
                      ),
                    ),
                  ),
                  const SizedBox(height: 18),
                  Text(
                    'Payment Successful',
                    style: AppTextStyles.bannerHeadline.copyWith(
                      fontSize: 20,
                      fontWeight: FontWeight.w700,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    _formattedDateTime,
                    style: AppTextStyles.transferLabel.copyWith(
                      fontSize: 14,
                      color: const Color(0xFFD6E882),
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ],
              ),
            ),

            // Smooth Slide-Up PaymentResult Layout
            if (_expanded)
              Expanded(
                child: SlideTransition(
                  position: _sheetSlide,
                  child: FadeTransition(
                    opacity: _sheetFade,
                    child: Column(
                      children: [
                        Expanded(
                          child: SingleChildScrollView(
                            padding: const EdgeInsets.fromLTRB(16, 16, 16, 20),
                            child: Column(
                              children: [
                                // Classic Success Card (Recipient + Amount + Split Expense + Actions)
                                Container(
                                  width: double.infinity,
                                  padding: const EdgeInsets.all(16),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF19191B),
                                    borderRadius: BorderRadius.circular(16),
                                    border: Border.all(color: const Color(0xFF2B2B2E), width: 1),
                                  ),
                                  child: Column(
                                    children: [
                                      Row(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Container(
                                            width: 44,
                                            height: 44,
                                            decoration: const BoxDecoration(
                                              color: Color(0xFFD80D72),
                                              shape: BoxShape.circle,
                                            ),
                                            alignment: Alignment.center,
                                            child: Text(
                                              widget.initials,
                                              style: AppTextStyles.sectionTitle.copyWith(fontSize: 16),
                                            ),
                                          ),
                                          const SizedBox(width: 14),
                                          Expanded(
                                            child: Column(
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              children: [
                                                Text(
                                                  widget.recipientName,
                                                  style: AppTextStyles.sectionTitle.copyWith(fontSize: 15),
                                                  maxLines: 1,
                                                  overflow: TextOverflow.ellipsis,
                                                ),
                                                const SizedBox(height: 2),
                                                Text(
                                                  widget.recipientDetail,
                                                  style: AppTextStyles.transferLabel.copyWith(
                                                    fontSize: 13,
                                                    color: const Color(0xFFA0A0A5),
                                                  ),
                                                  maxLines: 1,
                                                  overflow: TextOverflow.ellipsis,
                                                ),
                                                const SizedBox(height: 10),
                                                Row(
                                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                                  children: [
                                                    Text(
                                                      '₹${widget.formattedAmount}',
                                                      style: AppTextStyles.bannerHeadline.copyWith(
                                                        fontSize: 22,
                                                        fontWeight: FontWeight.w800,
                                                      ),
                                                    ),
                                                    Container(
                                                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                                                      decoration: BoxDecoration(
                                                        borderRadius: BorderRadius.circular(20),
                                                        border: Border.all(color: AppColors.moreAccent.withOpacity(0.6)),
                                                      ),
                                                      child: Text(
                                                        'Split Expense',
                                                        style: AppTextStyles.moreLink.copyWith(fontSize: 12),
                                                      ),
                                                    ),
                                                  ],
                                                ),
                                              ],
                                            ),
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 16),
                                      const Divider(height: 1, color: Color(0xFF28282C)),
                                      const SizedBox(height: 14),
                                      Row(
                                        children: [
                                          Expanded(
                                            child: _ActionOutlineButton(
                                              icon: Icons.receipt_long_outlined,
                                              label: 'View Details',
                                              onTap: () {},
                                            ),
                                          ),
                                          const SizedBox(width: 12),
                                          Expanded(
                                            child: _ActionOutlineButton(
                                              icon: Icons.share_outlined,
                                              label: 'Share Receipt',
                                              onTap: () {},
                                            ),
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),

                                const SizedBox(height: 14),

                                // Cashback Banner Card
                                Container(
                                  width: double.infinity,
                                  padding: const EdgeInsets.all(14),
                                  decoration: BoxDecoration(
                                    gradient: const LinearGradient(
                                      colors: [Color(0xFF241638), Color(0xFF19191B)],
                                    ),
                                    borderRadius: BorderRadius.circular(14),
                                    border: Border.all(color: const Color(0xFF3A2558)),
                                  ),
                                  child: Row(
                                    children: [
                                      const Icon(Icons.card_giftcard_rounded, color: AppColors.moreAccent, size: 28),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Text(
                                          'Cashback & Rewards\nTap to view available offers',
                                          style: AppTextStyles.transferLabel.copyWith(fontSize: 13),
                                        ),
                                      ),
                                      const Icon(Icons.chevron_right_rounded, color: Color(0xFFA0A0A5)),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),

                        // Bottom Done Button
                        Container(
                          width: double.infinity,
                          padding: EdgeInsets.fromLTRB(16, 10, 16, bottomInset > 0 ? bottomInset + 6 : 16),
                          color: AppColors.scaffoldBg,
                          child: Material(
                            color: AppColors.purpleGlowButton,
                            borderRadius: BorderRadius.circular(12),
                            child: InkWell(
                              onTap: () => Navigator.of(context).popUntil((route) => route.isFirst),
                              borderRadius: BorderRadius.circular(12),
                              child: Container(
                                height: 50,
                                alignment: Alignment.center,
                                child: Text(
                                  'Done',
                                  style: AppTextStyles.sectionTitle.copyWith(fontSize: 16),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _ActionOutlineButton extends StatelessWidget {
  const _ActionOutlineButton({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xFF232326),
      borderRadius: BorderRadius.circular(10),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: Container(
          height: 42,
          padding: const EdgeInsets.symmetric(horizontal: 10),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, color: AppColors.moreAccent, size: 18),
              const SizedBox(width: 8),
              Flexible(
                child: Text(
                  label,
                  style: AppTextStyles.transferLabel.copyWith(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
