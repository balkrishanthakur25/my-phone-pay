import 'package:flutter/material.dart';
import '../theme/app_text_styles.dart';

/// 5th Screen: Light NPCI-style 6-Digit UPI PIN entry screen with custom keypad,
/// security warning pill, dynamic payee/amount bar, and submit checkmark.
class UpiPinScreen extends StatefulWidget {
  const UpiPinScreen({
    super.key,
    required this.recipientName,
    required this.formattedAmount,
    this.bankName = 'Union Bank Of India',
    this.maskedAccount = 'XXXX4235',
  });

  final String recipientName;
  final String formattedAmount;
  final String bankName;
  final String maskedAccount;

  @override
  State<UpiPinScreen> createState() => _UpiPinScreenState();
}

class _UpiPinScreenState extends State<UpiPinScreen> {
  static const String _requiredPin = '662005';
  String _pin = '';

  void _onDigit(String digit) {
    if (_pin.length >= 6) return;
    setState(() => _pin += digit);
  }

  void _onBackspace() {
    if (_pin.isEmpty) return;
    setState(() => _pin = _pin.substring(0, _pin.length - 1));
  }

  void _onSubmit() {
    if (_pin.length < 6) {
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(
          const SnackBar(
            content: Text('Please enter 6-digit UPI PIN'),
            duration: Duration(milliseconds: 1200),
          ),
        );
      return;
    }
    if (_pin != _requiredPin) {
      setState(() => _pin = '');
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(
          const SnackBar(
            content: Text('Incorrect UPI PIN. Please enter 662005.'),
            backgroundColor: Color(0xFFB3261E),
            duration: Duration(milliseconds: 1500),
          ),
        );
      return;
    }
    Navigator.of(context).pop(true);
  }

  @override
  Widget build(BuildContext context) {
    final topInset = MediaQuery.paddingOf(context).top;
    final bottomInset = MediaQuery.paddingOf(context).bottom;

    return Scaffold(
      backgroundColor: const Color(0xFFF5F6F8),
      body: Column(
        children: [
          // Top Bank & UPI Header
          Container(
            color: const Color(0xFFF5F6F8),
            padding: EdgeInsets.fromLTRB(16, topInset + 10, 16, 12),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      widget.bankName,
                      style: AppTextStyles.transferLabel.copyWith(
                        fontSize: 14,
                        color: const Color(0xFF333333),
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      widget.maskedAccount,
                      style: AppTextStyles.sectionTitle.copyWith(
                        fontSize: 16,
                        color: const Color(0xFF1A1A1A),
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.4,
                      ),
                    ),
                  ],
                ),
                const _UpiWordmark(),
              ],
            ),
          ),

          // Sub-header bar: Recipient & Amount
          Container(
            width: double.infinity,
            color: const Color(0xFFE7E9EE),
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    'To: ${widget.recipientName}',
                    style: AppTextStyles.transferLabel.copyWith(
                      fontSize: 14.5,
                      color: const Color(0xFF333333),
                      fontWeight: FontWeight.w500,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                const SizedBox(width: 12),
                Text(
                  '₹${widget.formattedAmount}',
                  style: AppTextStyles.sectionTitle.copyWith(
                    fontSize: 15,
                    color: const Color(0xFF1A1A1A),
                  ),
                ),
              ],
            ),
          ),

          // Center PIN Entry & Warning
          Expanded(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(
                    'ENTER 6-DIGIT UPI PIN',
                    style: AppTextStyles.sectionTitle.copyWith(
                      fontSize: 13.5,
                      color: const Color(0xFF333333),
                      fontWeight: FontWeight.w600,
                      letterSpacing: 0.5,
                    ),
                  ),
                  const SizedBox(height: 36),

                  // 6 Underline Slots
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(6, (index) {
                      final filled = index < _pin.length;
                      final active = index == _pin.length;
                      return Container(
                        width: 40,
                        height: 36,
                        margin: const EdgeInsets.symmetric(horizontal: 6),
                        decoration: BoxDecoration(
                          border: Border(
                            bottom: BorderSide(
                              color: active || filled
                                  ? const Color(0xFF1A1A1A)
                                  : const Color(0xFFB5B9C2),
                              width: active ? 2.0 : 1.6,
                            ),
                          ),
                        ),
                        alignment: Alignment.center,
                        child: filled
                            ? Container(
                                width: 11,
                                height: 11,
                                decoration: const BoxDecoration(
                                  color: Color(0xFF1A1A1A),
                                  shape: BoxShape.circle,
                                ),
                              )
                            : null,
                      );
                    }),
                  ),

                  const SizedBox(height: 52),

                  // Amber Security Warning Pill
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF1E2BC),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 24,
                          height: 24,
                          decoration: const BoxDecoration(
                            color: Color(0xFFE5A400),
                            shape: BoxShape.circle,
                          ),
                          alignment: Alignment.center,
                          child: const Text(
                            '!',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                              height: 1.0,
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            'UPI PIN will keep your account secure from unauthorized access. Do not share this PIN with anyone.',
                            textAlign: TextAlign.center,
                            style: AppTextStyles.transferLabel.copyWith(
                              fontSize: 12.5,
                              color: const Color(0xFF2B2B2B),
                              height: 1.35,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),

          // Custom Navy Numeric Keypad
          Container(
            color: const Color(0xFFEBEDF2),
            padding: EdgeInsets.fromLTRB(12, 10, 12, bottomInset > 0 ? bottomInset + 6 : 16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                _KeypadRow(digits: const ['1', '2', '3'], onDigit: _onDigit),
                _KeypadRow(digits: const ['4', '5', '6'], onDigit: _onDigit),
                _KeypadRow(digits: const ['7', '8', '9'], onDigit: _onDigit),
                Row(
                  children: [
                    Expanded(
                      child: InkWell(
                        onTap: _onBackspace,
                        borderRadius: BorderRadius.circular(12),
                        child: Container(
                          height: 58,
                          alignment: Alignment.center,
                          child: const Icon(
                            Icons.backspace_rounded,
                            color: Color(0xFF0E2166),
                            size: 26,
                          ),
                        ),
                      ),
                    ),
                    Expanded(
                      child: InkWell(
                        onTap: () => _onDigit('0'),
                        borderRadius: BorderRadius.circular(12),
                        child: Container(
                          height: 58,
                          alignment: Alignment.center,
                          child: Text(
                            '0',
                            style: AppTextStyles.bannerHeadline.copyWith(
                              fontSize: 28,
                              fontWeight: FontWeight.w400,
                              color: const Color(0xFF142663),
                            ),
                          ),
                        ),
                      ),
                    ),
                    Expanded(
                      child: Center(
                        child: InkWell(
                          onTap: _onSubmit,
                          borderRadius: BorderRadius.circular(28),
                          child: Container(
                            width: 52,
                            height: 52,
                            decoration: BoxDecoration(
                              color: _pin.length == 6
                                  ? const Color(0xFF0B1B5C)
                                  : const Color(0xFF0B1B5C).withOpacity(0.85),
                              shape: BoxShape.circle,
                            ),
                            alignment: Alignment.center,
                            child: const Icon(Icons.check_rounded, color: Colors.white, size: 28),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _KeypadRow extends StatelessWidget {
  const _KeypadRow({required this.digits, required this.onDigit});

  final List<String> digits;
  final ValueChanged<String> onDigit;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: digits
          .map(
            (d) => Expanded(
              child: InkWell(
                onTap: () => onDigit(d),
                borderRadius: BorderRadius.circular(12),
                child: Container(
                  height: 58,
                  alignment: Alignment.center,
                  child: Text(
                    d,
                    style: AppTextStyles.bannerHeadline.copyWith(
                      fontSize: 28,
                      fontWeight: FontWeight.w400,
                      color: const Color(0xFF142663),
                    ),
                  ),
                ),
              ),
            ),
          )
          .toList(),
    );
  }
}

class _UpiWordmark extends StatelessWidget {
  const _UpiWordmark();

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          'UPI',
          style: AppTextStyles.bannerHeadline.copyWith(
            fontSize: 22,
            fontWeight: FontWeight.w800,
            fontStyle: FontStyle.italic,
            color: const Color(0xFF4A4A4A),
            letterSpacing: -0.5,
          ),
        ),
        const SizedBox(width: 2),
        const Icon(Icons.play_arrow_rounded, color: Color(0xFFE66C1C), size: 18),
        Transform.translate(
          offset: const Offset(-10, 0),
          child: const Icon(Icons.play_arrow_rounded, color: Color(0xFF158A43), size: 18),
        ),
      ],
    );
  }
}
