/// Parsed UPI QR payload passed from QrScannerScreen to PayAmountScreen.
class UpiQrData {
  const UpiQrData({
    required this.vpa,
    required this.payeeName,
    this.bankingName = '',
    this.amount,
    this.note = '',
  });

  final String vpa;
  final String payeeName;
  final String bankingName;
  final double? amount;
  final String note;

  String get displayName => payeeName.isNotEmpty ? payeeName : vpa;

  String get displayBankingName =>
      bankingName.isNotEmpty ? bankingName : displayName;

  String get initials {
    final parts = displayName
        .trim()
        .split(RegExp(r'\s+'))
        .where((p) => p.isNotEmpty)
        .toList();
    if (parts.isEmpty) return '?';
    if (parts.length == 1) return parts.first[0].toUpperCase();
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }

  /// Parses standard `upi://pay?pa=...&pn=...&am=...&tn=...` QR payloads.
  static UpiQrData? parse(String raw) {
    final trimmed = raw.trim();
    if (!trimmed.toLowerCase().startsWith('upi://pay?')) return null;
    final uri = Uri.tryParse(trimmed);
    if (uri == null) return null;

    final params = <String, String>{};
    uri.queryParameters.forEach((k, v) {
      params[k.toLowerCase()] = v.trim();
    });

    final vpa = params['pa'] ?? '';
    if (vpa.isEmpty || !vpa.contains('@')) return null;

    final pn = params['pn'] ?? '';
    final am = double.tryParse(params['am'] ?? '');
    final tn = params['tn'] ?? '';

    return UpiQrData(
      vpa: vpa,
      payeeName: pn,
      bankingName: pn,
      amount: (am != null && am > 0) ? am : null,
      note: tn,
    );
  }
}
