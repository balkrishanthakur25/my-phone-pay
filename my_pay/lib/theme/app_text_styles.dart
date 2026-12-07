import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'app_colors.dart';

/// Central Inter typography styles for My Pay.
abstract final class AppTextStyles {
  static TextStyle get bannerHeadline => GoogleFonts.inter(
        fontSize: 22,
        fontWeight: FontWeight.w800,
        height: 1.18,
        letterSpacing: -0.3,
        color: AppColors.textPrimary,
      );

  static TextStyle get activateButton => GoogleFonts.inter(
        fontSize: 14,
        fontWeight: FontWeight.w600,
        color: const Color(0xFF0A0A0A),
      );

  static TextStyle get sectionTitle => GoogleFonts.inter(
        fontSize: 16,
        fontWeight: FontWeight.w700,
        color: AppColors.textPrimary,
      );

  static TextStyle get referChip => GoogleFonts.inter(
        fontSize: 12.5,
        fontWeight: FontWeight.w600,
        color: AppColors.referText,
      );

  static TextStyle get transferLabel => GoogleFonts.inter(
        fontSize: 13,
        fontWeight: FontWeight.w500,
        height: 1.25,
        color: AppColors.textPrimary,
      );

  static TextStyle get offerTag => GoogleFonts.inter(
        fontSize: 10.5,
        fontWeight: FontWeight.w700,
        color: AppColors.textPrimary,
      );

  static TextStyle get offerChipText => GoogleFonts.inter(
        fontSize: 13,
        fontWeight: FontWeight.w500,
        color: AppColors.textPrimary,
      );

  static TextStyle get billLabel => GoogleFonts.inter(
        fontSize: 12.5,
        fontWeight: FontWeight.w500,
        height: 1.25,
        color: AppColors.textPrimary,
      );

  static TextStyle get moreLink => GoogleFonts.inter(
        fontSize: 13.5,
        fontWeight: FontWeight.w600,
        color: AppColors.moreAccent,
      );

  static TextStyle navLabel({required bool selected}) => GoogleFonts.inter(
        fontSize: 11,
        fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
        color: selected ? AppColors.textPrimary : AppColors.textSecondary,
      );
}
