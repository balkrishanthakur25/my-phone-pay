import 'package:flutter/material.dart';
import '../theme/app_colors.dart';
import '../theme/app_text_styles.dart';
import '../widgets/bill_tile.dart';
import '../widgets/bottom_nav_bar.dart';
import '../widgets/custom_icons.dart';
import '../widgets/header_banner.dart';
import '../widgets/offer_chip.dart';
import '../widgets/section_title.dart';
import '../widgets/transfer_item.dart';
import 'qr_scanner_screen.dart';

/// Complete "My Pay" Android home screen matching the dark fintech layout.
class MyPayHomeScreen extends StatefulWidget {
  const MyPayHomeScreen({super.key});

  @override
  State<MyPayHomeScreen> createState() => _MyPayHomeScreenState();
}

class _MyPayHomeScreenState extends State<MyPayHomeScreen> {
  int _selectedNav = 0;

  void _showDemoNotice(String label) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text('$label tapped'),
          duration: const Duration(milliseconds: 1400),
          backgroundColor: AppColors.cardBg,
        ),
      );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.scaffoldBg,
      extendBodyBehindAppBar: true,
      bottomNavigationBar: BottomNavBar(
        selectedIndex: _selectedNav,
        onSelect: (index) => setState(() => _selectedNav = index),
        onScanTap: () => Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => const QrScannerScreen()),
        ),
      ),
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 1. Header Banner
            HeaderBanner(
              onAvatarTap: () => _showDemoNotice('Profile'),
              onHelpTap: () => _showDemoNotice('Help'),
              onActivateTap: () => _showDemoNotice('Credit Score'),
            ),

            // 2. Money Transfers
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 18, 24, 0),
              child: SectionTitle(
                title: 'Money Transfers',
                trailing: _ReferPillChip(
                  onTap: () => _showDemoNotice('Refer & Earn'),
                ),
              ),
            ),
            const SizedBox(height: 18),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TransferItem(
                    label: 'To Mobile\nNumber',
                    iconType: TransferIconType.mobile,
                    showOffersBadge: true,
                    onTap: () => _showDemoNotice('To Mobile Number'),
                  ),
                  TransferItem(
                    label: 'To Bank &\nSelf A/c',
                    iconType: TransferIconType.bank,
                    onTap: () => _showDemoNotice('To Bank & Self A/c'),
                  ),
                  TransferItem(
                    label: 'My Pay\nWallet',
                    iconType: TransferIconType.wallet,
                    onTap: () => _showDemoNotice('My Pay Wallet'),
                  ),
                  TransferItem(
                    label: 'Check\nBalance',
                    iconType: TransferIconType.balance,
                    onTap: () => _showDemoNotice('Check Balance'),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 18),

            // 3. Offer chips strip
            Container(
              width: double.infinity,
              color: AppColors.surfaceDark,
              padding: const EdgeInsets.symmetric(vertical: 10),
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Row(
                  children: [
                    OfferChip(
                      text: 'Up to ₹100 Cashback on UPI*',
                      iconType: OfferIconType.cashbackPercent,
                      onTap: () => _showDemoNotice('UPI Cashback Offer'),
                    ),
                    const SizedBox(width: 10),
                    OfferChip(
                      text: 'Daily Mutual Fund SIPs',
                      iconType: OfferIconType.mutualFund,
                      onTap: () => _showDemoNotice('Daily Mutual Fund'),
                    ),
                  ],
                ),
              ),
            ),

            // 4. Recharge & Bills
            const Padding(
              padding: EdgeInsets.fromLTRB(24, 18, 24, 14),
              child: SectionTitle(title: 'Recharge & Bills'),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  BillTile(
                    label: 'Mobile\nRecharge',
                    iconType: BillIconType.mobileRecharge,
                    onTap: () => _showDemoNotice('Mobile Recharge'),
                  ),
                  BillTile(
                    label: 'Tuition\nFees',
                    iconType: BillIconType.tuitionFees,
                    onTap: () => _showDemoNotice('Tuition Fees'),
                  ),
                  BillTile(
                    label: 'Electricity\nBill',
                    iconType: BillIconType.electricityBill,
                    onTap: () => _showDemoNotice('Electricity Bill'),
                  ),
                  BillTile(
                    label: 'Loan\nRepayment',
                    iconType: BillIconType.loanRepayment,
                    onTap: () => _showDemoNotice('Loan Repayment'),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 14),

            // Promo & More row
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Row(
                children: [
                  Expanded(
                    child: Material(
                      color: AppColors.cardBg,
                      borderRadius: BorderRadius.circular(14),
                      child: InkWell(
                        onTap: () => _showDemoNotice('Get Jio SIM'),
                        borderRadius: BorderRadius.circular(14),
                        child: Container(
                          height: 50,
                          padding: const EdgeInsets.symmetric(horizontal: 14),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: AppColors.cardBorder, width: 1),
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: Text(
                                  'Get Jio SIM delivered – FREE',
                                  style: AppTextStyles.offerChipText.copyWith(fontSize: 12.5),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                              const SizedBox(width: 8),
                              const SimCardGlyph(size: 26),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Material(
                    color: AppColors.cardBg,
                    borderRadius: BorderRadius.circular(14),
                    child: InkWell(
                      onTap: () => _showDemoNotice('More Bills'),
                      borderRadius: BorderRadius.circular(14),
                      child: Container(
                        height: 50,
                        padding: const EdgeInsets.symmetric(horizontal: 18),
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: AppColors.cardBorder, width: 1),
                        ),
                        alignment: Alignment.center,
                        child: Text('More →', style: AppTextStyles.moreLink),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 20),

            // 5. Loans
            const Divider(height: 1, thickness: 1, color: AppColors.divider),
            const Padding(
              padding: EdgeInsets.fromLTRB(24, 16, 24, 24),
              child: SectionTitle(title: 'Loans'),
            ),
            const SizedBox(height: 72),
          ],
        ),
      ),
    );
  }
}

class _ReferPillChip extends StatelessWidget {
  const _ReferPillChip({this.onTap});

  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.referBg,
      borderRadius: BorderRadius.circular(20),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: AppColors.referBorder, width: 1),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 17,
                height: 17,
                decoration: const BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: LinearGradient(
                    colors: [Color(0xFFFFA84C), Color(0xFFFF6E24)],
                  ),
                ),
                alignment: Alignment.center,
                child: const Text(
                  '₹',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    height: 1.0,
                  ),
                ),
              ),
              const SizedBox(width: 6),
              Text('Refer → ₹1200', style: AppTextStyles.referChip),
            ],
          ),
        ),
      ),
    );
  }
}
