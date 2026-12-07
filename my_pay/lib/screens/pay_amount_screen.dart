import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../theme/app_colors.dart';
import '../theme/app_text_styles.dart';
import '../utils/upi_qr_parser.dart';
import '../widgets/account_selection_sheet.dart';
import 'payment_processing_screen.dart';
import 'payment_success_screen.dart';
import 'upi_pin_screen.dart';

/// 3rd Screen: "Pay" amount & optional message screen with immediate autofocus,
/// single clean border (no double focus ring), and full-width "Proceed To Pay" bar.
class PayAmountScreen extends StatefulWidget {
  const PayAmountScreen({
    super.key,
    this.qrData,
    this.verified = true,
  });

  final UpiQrData? qrData;
  final bool verified;

  @override
  State<PayAmountScreen> createState() => _PayAmountScreenState();
}

class _PayAmountScreenState extends State<PayAmountScreen> {
  final TextEditingController _amountController = TextEditingController();
  final TextEditingController _messageController = TextEditingController();
  final FocusNode _amountFocus = FocusNode();
  final FocusNode _messageFocus = FocusNode();

  bool _amountFocused = true;
  bool _messageFocused = false;

  @override
  void initState() {
    super.initState();
    if (widget.qrData?.amount != null) {
      final am = widget.qrData!.amount!;
      _amountController.text =
          am == am.roundToDouble() ? am.toInt().toString() : am.toStringAsFixed(2);
    }
    if ((widget.qrData?.note ?? '').isNotEmpty) {
      _messageController.text = widget.qrData!.note;
    }
    _amountFocus.addListener(() {
      if (mounted) setState(() => _amountFocused = _amountFocus.hasFocus);
    });
    _messageFocus.addListener(() {
      if (mounted) setState(() => _messageFocused = _messageFocus.hasFocus);
    });
    _amountController.addListener(() {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _amountController.dispose();
    _messageController.dispose();
    _amountFocus.dispose();
    _messageFocus.dispose();
    super.dispose();
  }

  double get _parsedAmount => double.tryParse(_amountController.text.trim()) ?? 0;
  bool get _canProceed => _parsedAmount > 0;

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    final displayName = widget.qrData?.displayName ?? 'BALKRISHAN THAKUR';
    final bankingName = widget.qrData?.displayBankingName ?? displayName;
    final initials = widget.qrData?.initials ?? 'BT';

    return Scaffold(
      backgroundColor: AppColors.scaffoldBg,
      resizeToAvoidBottomInset: true,
      appBar: AppBar(
        backgroundColor: AppColors.scaffoldBg,
        elevation: 0,
        scrolledUnderElevation: 0,
        leading: IconButton(
          onPressed: () => Navigator.of(context).pop(),
          icon: const Icon(Icons.arrow_back_rounded, color: Colors.white, size: 24),
        ),
        titleSpacing: 4,
        title: Text(
          'Pay',
          style: AppTextStyles.sectionTitle.copyWith(fontSize: 18),
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 16),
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
      body: Column(
        children: [
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 20),
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.fromLTRB(16, 18, 16, 20),
                decoration: BoxDecoration(
                  color: const Color(0xFF19191B),
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Recipient Header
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
                            initials,
                            style: AppTextStyles.sectionTitle.copyWith(
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                displayName,
                                style: AppTextStyles.sectionTitle.copyWith(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w700,
                                  letterSpacing: 0.2,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Wrap(
                                crossAxisAlignment: WrapCrossAlignment.center,
                                children: [
                                  Text(
                                    'Banking name: $bankingName ',
                                    style: AppTextStyles.transferLabel.copyWith(
                                      fontSize: 14,
                                      color: const Color(0xFFA6A6AA),
                                      fontWeight: FontWeight.w400,
                                      height: 1.35,
                                    ),
                                  ),
                                  if (widget.verified)
                                    const Icon(
                                      Icons.verified_user_rounded,
                                      color: Color(0xFF1B873F),
                                      size: 16,
                                    ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),

                    const SizedBox(height: 18),

                    // Amount Input (single clean border, no double focus outline)
                    GestureDetector(
                      onTap: () => _amountFocus.requestFocus(),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 140),
                        height: 58,
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        decoration: BoxDecoration(
                          color: const Color(0xFF141416),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                            color: _amountFocused ? const Color(0xFF9D50FF) : const Color(0xFF424246),
                            width: _amountFocused ? 1.8 : 1.0,
                          ),
                        ),
                        child: Row(
                          children: [
                            Text(
                              '₹',
                              style: AppTextStyles.bannerHeadline.copyWith(
                                fontSize: 23,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: TextField(
                                controller: _amountController,
                                focusNode: _amountFocus,
                                autofocus: true,
                                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                                inputFormatters: [
                                  FilteringTextInputFormatter.allow(RegExp(r'^\d*\.?\d{0,2}')),
                                ],
                                cursorColor: const Color(0xFF9D50FF),
                                style: AppTextStyles.bannerHeadline.copyWith(
                                  fontSize: 22,
                                  fontWeight: FontWeight.w700,
                                ),
                                decoration: InputDecoration(
                                  border: InputBorder.none,
                                  enabledBorder: InputBorder.none,
                                  focusedBorder: InputBorder.none,
                                  isDense: true,
                                  contentPadding: EdgeInsets.zero,
                                  hintText: 'Enter amount',
                                  hintStyle: AppTextStyles.transferLabel.copyWith(
                                    fontSize: 22,
                                    fontWeight: FontWeight.w500,
                                    color: const Color(0xFF8E8E93),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),

                    const SizedBox(height: 14),

                    // Optional Message Input (single clean border)
                    GestureDetector(
                      onTap: () => _messageFocus.requestFocus(),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 140),
                        height: 52,
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        decoration: BoxDecoration(
                          color: const Color(0xFF141416),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                            color: _messageFocused ? const Color(0xFF9D50FF) : const Color(0xFF424246),
                            width: _messageFocused ? 1.8 : 1.0,
                          ),
                        ),
                        alignment: Alignment.centerLeft,
                        child: TextField(
                          controller: _messageController,
                          focusNode: _messageFocus,
                          maxLength: 80,
                          cursorColor: const Color(0xFF9D50FF),
                          style: AppTextStyles.transferLabel.copyWith(
                            fontSize: 15,
                            color: Colors.white,
                          ),
                          decoration: InputDecoration(
                            counterText: '',
                            border: InputBorder.none,
                            enabledBorder: InputBorder.none,
                            focusedBorder: InputBorder.none,
                            isDense: true,
                            contentPadding: EdgeInsets.zero,
                            hintText: 'Add a message (optional)',
                            hintStyle: AppTextStyles.transferLabel.copyWith(
                              fontSize: 15,
                              color: const Color(0xFF7A7A80),
                              fontWeight: FontWeight.w400,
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

          // Full-width bottom "Proceed To Pay" bar docked above keyboard
          Container(
            width: double.infinity,
            padding: EdgeInsets.only(bottom: bottomInset),
            color: _canProceed ? AppColors.purpleGlowButton : const Color(0xFF525256),
            child: InkWell(
              onTap: _canProceed
                  ? () {
                      FocusScope.of(context).unfocus();
                      final rawAmt = _amountController.text.trim();
                      showAccountSelectionSheet(
                        context: context,
                        formattedAmount: rawAmt,
                        onPayConfirmed: () async {
                          final pinOk = await Navigator.of(context).push<bool>(
                            MaterialPageRoute(
                              builder: (_) => UpiPinScreen(
                                recipientName: displayName,
                                formattedAmount: rawAmt,
                              ),
                            ),
                          );
                          if (pinOk != true || !context.mounted) return;
                          final processed = await Navigator.of(context).push<bool>(
                            MaterialPageRoute(
                              builder: (_) => PaymentProcessingScreen(
                                formattedAmount: rawAmt,
                              ),
                            ),
                          );
                          if (processed == true && context.mounted) {
                            await Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => PaymentSuccessScreen(
                                  recipientName: displayName,
                                  recipientDetail: widget.qrData?.vpa ?? 'balkrishan@upi',
                                  initials: initials,
                                  formattedAmount: rawAmt,
                                ),
                              ),
                            );
                          }
                        },
                      );
                    }
                  : null,
              child: Container(
                height: 54,
                alignment: Alignment.center,
                child: Text(
                  'Proceed To Pay',
                  style: AppTextStyles.sectionTitle.copyWith(
                    fontSize: 15.5,
                    fontWeight: FontWeight.w600,
                    color: _canProceed ? Colors.white : const Color(0xFFC8C8CC),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
