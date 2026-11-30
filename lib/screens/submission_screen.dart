import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../services/plas_storage_service.dart';
import '../services/problem_repository.dart';
import '../services/txt_submission_service.dart';
import '../theme/app_theme.dart';
import '../widgets/submission_export_modal.dart';

class ParsedRecordItem {
  final String problemId;
  final String problemName;
  final String timestamp;
  final double accuracy;
  final List<({String answer, bool isCorrect})> answers;

  ParsedRecordItem({
    required this.problemId,
    required this.problemName,
    required this.timestamp,
    required this.accuracy,
    required this.answers,
  });
}

class SubmissionScreen extends StatefulWidget {
  const SubmissionScreen({super.key});

  @override
  State<SubmissionScreen> createState() => _SubmissionScreenState();
}

class _SubmissionScreenState extends State<SubmissionScreen> {
  final TextEditingController _studentIdController = TextEditingController();
  final TextEditingController _studentNameController = TextEditingController();
  final TextEditingController _courseNameController = TextEditingController();
  final TextEditingController _recordController = TextEditingController();
  final GlobalKey _saveButtonKey = GlobalKey();
  bool _isLoading = false;
  bool _showVisualMode = true;
  List<ParsedRecordItem> _parsedRecords = [];
  String? _recordHash;

  @override
  void initState() {
    super.initState();
    _loadSavedStudentInfo();
  }

  Future<void> _loadSavedStudentInfo() async {
    final savedId = await PlasStorageService.getStudentId();
    final savedName = await PlasStorageService.getStudentName();
    final savedCourse = await PlasStorageService.getCourseName();
    if (mounted) {
      if (savedId.isNotEmpty) _studentIdController.text = savedId;
      if (savedName.isNotEmpty) _studentNameController.text = savedName;
      _courseNameController.text = savedCourse;
    }
  }

  @override
  void dispose() {
    _studentIdController.dispose();
    _studentNameController.dispose();
    _courseNameController.dispose();
    _recordController.dispose();
    super.dispose();
  }

  Future<void> _handleShowRecord() async {
    final uid = _studentIdController.text.trim();
    final name = _studentNameController.text.trim();
    final course = _courseNameController.text.trim();

    if (uid.isEmpty) {
      setState(() {
        _recordController.text = 'Fill in Student ID';
        _parsedRecords = [];
        _recordHash = null;
      });
      return;
    }

    if (mounted) {
      setState(() => _isLoading = true);
    }
    await PlasStorageService.setStudentId(uid);
    if (name.isNotEmpty) await PlasStorageService.setStudentName(name);
    if (course.isNotEmpty) await PlasStorageService.setCourseName(course);

    final text = await PlasStorageService.generateRecordText(uid);
    final rawRecords = await PlasStorageService.getAllRecords();
    final allProblems = await ProblemRepository.getProblems();
    final problemNameMap = {for (var p in allProblems) p.statement: p.name};

    String? hash;
    final lines = text.split('\n');
    if (lines.isNotEmpty && lines.first.trim().length == 64 && !lines.first.contains(' ')) {
      hash = lines.first.trim();
    }

    final parsed = <ParsedRecordItem>[];
    for (final rec in rawRecords) {
      final keyParts = rec.key.split('\t');
      final statementId = keyParts[0].trim();
      final timeStr = keyParts.length > 1 ? keyParts[1].trim() : '';
      final pName = problemNameMap[statementId] ?? 'Problem $statementId';
      final ansList = TxtSubmissionService.parseStorageValueAnswers(rec.value);

      double acc = 0.0;
      final accMatch = RegExp(r'Accuracy:\s*([\d\.]+)%').firstMatch(rec.value);
      if (accMatch != null) {
        acc = double.tryParse(accMatch.group(1) ?? '0') ?? 0.0;
      } else if (ansList.isNotEmpty) {
        final correctCount = ansList.where((a) => a.isCorrect).length;
        acc = (correctCount / ansList.length) * 100.0;
      }

      parsed.add(ParsedRecordItem(
        problemId: statementId,
        problemName: pName,
        timestamp: timeStr,
        accuracy: acc,
        answers: ansList,
      ));
    }

    if (mounted) {
      setState(() {
        _recordController.text = text;
        _parsedRecords = parsed;
        _recordHash = hash;
        _isLoading = false;
      });
    }
  }

  Future<void> _handleSave() async {
    final uid = _studentIdController.text.trim();
    final content = _recordController.text.trim();

    if (uid.isEmpty ||
        content.isEmpty ||
        content == 'Fill in Student ID' ||
        content.startsWith('No records found')) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please enter Student ID and answer some problems first!'),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Save & Export Record'),
        content: Text(
          'File: V_CH1_$uid.txt\n\nAccording to PLAS workflow, saving the record will export the text file and clear the local attempt records. Proceed?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.primary),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Save & Export', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      try {
        // Calculate safe share popover origin for iOS / iPadOS
        Rect? shareOrigin;
        final RenderBox? buttonBox =
            _saveButtonKey.currentContext?.findRenderObject() as RenderBox?;
        if (buttonBox != null && buttonBox.hasSize) {
          shareOrigin = buttonBox.localToGlobal(Offset.zero) & buttonBox.size;
        } else if (mounted) {
          final size = MediaQuery.of(context).size;
          shareOrigin = Rect.fromLTWH(0, 0, size.width, size.height / 2);
        }

        final savedFile = await PlasStorageService.shareRecordFile(
          studentId: uid,
          recordContent: content,
          clearAfterShare: true,
          sharePositionOrigin: shareOrigin,
        );
        if (mounted) {
          setState(() {
            _recordController.text =
                'Records saved and exported successfully!\nFile: ${savedFile.path}';
            _parsedRecords = [];
            _recordHash = null;
          });
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('Saved V_CH1_$uid.txt successfully!'),
              backgroundColor: const Color(0xFF1BBC9B),
              duration: const Duration(seconds: 3),
            ),
          );
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('Error exporting file: $e'),
              backgroundColor: Colors.red,
            ),
          );
        }
      }
    }
  }

  void _copyToClipboard() {
    if (_recordController.text.isNotEmpty) {
      Clipboard.setData(ClipboardData(text: _recordController.text));
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Record copied to clipboard!'),
          duration: Duration(seconds: 2),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Title
        Row(
          children: const [
            Icon(Icons.send_rounded, color: AppTheme.primary, size: 22),
            SizedBox(width: 8),
            Expanded(
              child: Text(
                'Submission',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF2C3E50),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),

        // Step 1: Student Information
        _buildStepBadge('1', 'Enter your Student ID'),
        const SizedBox(height: 8),
        TextField(
          controller: _studentIdController,
          decoration: const InputDecoration(
            labelText: 'Student ID *',
            hintText: 'e.g. 1301204012',
            prefixIcon: Icon(Icons.badge_outlined),
          ),
        ),
        const SizedBox(height: 8),
        TextField(
          controller: _studentNameController,
          decoration: const InputDecoration(
            labelText: 'Student Name',
            hintText: 'e.g. Budi Santoso',
            prefixIcon: Icon(Icons.person_outline),
          ),
        ),
        const SizedBox(height: 8),
        TextField(
          controller: _courseNameController,
          decoration: const InputDecoration(
            labelText: 'Course Name',
            hintText: 'e.g. Hardware Description Language',
            prefixIcon: Icon(Icons.school_outlined),
          ),
        ),

        const SizedBox(height: 20),

        // Step 2: Show Record
        _buildStepBadge('2', 'Display your answer records'),
        const SizedBox(height: 8),
        OutlinedButton.icon(
          icon: _isLoading
              ? const SizedBox(
                  width: 16,
                  height: 16,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Icon(Icons.history_edu, color: Color(0xFF2C3E50)),
          label: const Text(
            'Show Record',
            style: TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF2C3E50)),
          ),
          style: OutlinedButton.styleFrom(
            padding: const EdgeInsets.symmetric(vertical: 12),
            side: const BorderSide(color: Color(0xFFCED4DA)),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
          ),
          onPressed: _isLoading ? null : _handleShowRecord,
        ),
        const SizedBox(height: 10),
        _buildRecordDisplay(),

        const SizedBox(height: 20),

        // Step 3: Generate Submission & Export
        _buildStepBadge('3', 'Save & Export Record File'),
        const SizedBox(height: 8),

        // Primary: Generate TXT Submission
        ElevatedButton.icon(
          icon: const Icon(Icons.description_outlined, color: Colors.white),
          label: const Text(
            'Generate TXT Submission',
            style: TextStyle(
              color: Colors.white,
              fontSize: 15,
              fontWeight: FontWeight.bold,
            ),
          ),
          style: ElevatedButton.styleFrom(
            backgroundColor: AppTheme.primary,
            padding: const EdgeInsets.symmetric(vertical: 14),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
            elevation: 2,
          ),
          onPressed: () => SubmissionExportModal.show(context),
        ),
        const SizedBox(height: 10),

        // Secondary: Classic PLAS Save
        ElevatedButton.icon(
          key: _saveButtonKey,
          icon: const Icon(Icons.save_alt, color: Colors.white),
          label: const Text(
            'Save',
            style: TextStyle(
              color: Colors.white,
              fontSize: 16,
              fontWeight: FontWeight.bold,
            ),
          ),
          style: ElevatedButton.styleFrom(
            backgroundColor: AppTheme.topButtonColor,
            padding: const EdgeInsets.symmetric(vertical: 14),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
            elevation: 2,
          ),
          onPressed: _handleSave,
        ),

        const SizedBox(height: 24),

        // Instruction card
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: const Color(0xFFE8F4F8),
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: const Color(0xFFBEE5EB)),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: const [
              Icon(Icons.info_outline, color: Color(0xFF0C5460), size: 18),
              SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Instructions:\n1. Input your Student ID, Name, and Course Name.\n2. Tap "Generate TXT Submission" to produce a clean submission report containing your student info, question answers, grades, and accuracy summary, ready to save to your device or share via Email and Microsoft Teams.\n3. Alternatively, tap "Save PLAS Format" to export the raw V_CH1_<StudentID>.txt hash file.',
                  style: TextStyle(
                    fontSize: 12,
                    color: Color(0xFF0C5460),
                    height: 1.4,
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildStepBadge(String step, String label) {
    return Row(
      children: [
        Container(
          width: 24,
          height: 24,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: const Color(0xFF343A40),
            borderRadius: BorderRadius.circular(6),
          ),
          child: Text(
            step,
            style: const TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.bold,
              fontSize: 12,
              fontFamily: 'monospace',
            ),
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            label,
            style: const TextStyle(
              fontWeight: FontWeight.w600,
              fontSize: 13,
              color: Color(0xFF495057),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildRecordDisplay() {
    if (_recordController.text == 'Fill in Student ID') {
      return Stack(
        children: [
          Container(
            width: double.infinity,
            margin: const EdgeInsets.only(top: 4),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: const Color(0xFFFFFBEB),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: const Color(0xFFFDE68A)),
            ),
            child: Row(
              children: const [
                Icon(Icons.warning_amber_rounded, color: Color(0xFFD97706), size: 22),
                SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Fill in Student ID',
                    style: TextStyle(
                      color: Color(0xFF92400E),
                      fontWeight: FontWeight.bold,
                      fontSize: 13,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Offstage(
            offstage: true,
            child: TextField(controller: _recordController),
          ),
        ],
      );
    }

    if (_recordController.text.startsWith('No records found')) {
      return Stack(
        children: [
          Container(
            width: double.infinity,
            margin: const EdgeInsets.only(top: 4),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: const Color(0xFFEFF6FF),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: const Color(0xFFBFDBFE)),
            ),
            child: Row(
              children: [
                const Icon(Icons.info_outline, color: Color(0xFF2563EB), size: 22),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    _recordController.text,
                    style: const TextStyle(
                      color: Color(0xFF1E40AF),
                      fontWeight: FontWeight.w600,
                      fontSize: 13,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Offstage(
            offstage: true,
            child: TextField(controller: _recordController),
          ),
        ],
      );
    }

    if (_recordController.text.isEmpty) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(vertical: 24, horizontal: 16),
        decoration: BoxDecoration(
          color: const Color(0xFFF8F9FA),
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Column(
          children: const [
            Icon(Icons.assignment_outlined, size: 36, color: Color(0xFF94A3B8)),
            SizedBox(height: 8),
            Text(
              'Your answer records will appear here after clicking "Show Record"',
              textAlign: TextAlign.center,
              style: TextStyle(color: Color(0xFF64748B), fontSize: 13),
            ),
          ],
        ),
      );
    }

    // Records available
    return Stack(
      children: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Controls row: View Mode Toggle & Copy Button
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 8,
              runSpacing: 8,
              children: [
                Container(
                  padding: const EdgeInsets.all(3),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF1F5F9),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      _buildViewSwitchOption(
                        label: 'Cards',
                        icon: Icons.dashboard_outlined,
                        isSelected: _showVisualMode,
                        onTap: () => setState(() => _showVisualMode = true),
                      ),
                      _buildViewSwitchOption(
                        label: 'Raw PLAS',
                        icon: Icons.code,
                        isSelected: !_showVisualMode,
                        onTap: () => setState(() => _showVisualMode = false),
                      ),
                    ],
                  ),
                ),
                IconButton.filledTonal(
                  icon: const Icon(Icons.copy, size: 18),
                  tooltip: 'Copy record',
                  onPressed: _copyToClipboard,
                  style: IconButton.styleFrom(
                    backgroundColor: const Color(0xFFF1F5F9),
                    foregroundColor: AppTheme.primary,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),

            if (_showVisualMode) ...[
              // Authenticity Hash Banner
              if (_recordHash != null)
                Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.verified, size: 16, color: Color(0xFF0F766E)),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Hash: ${_recordHash!.length > 24 ? '${_recordHash!.substring(0, 16)}...${_recordHash!.substring(_recordHash!.length - 8)}' : _recordHash!}',
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontFamily: 'monospace',
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF475569),
                          ),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                        decoration: BoxDecoration(
                          color: const Color(0xFFCCFBF1),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: const Text(
                          'AUTHENTIC',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: Color(0xFF0F766E),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

              // Visual Problem Cards
              if (_parsedRecords.isNotEmpty) ...[
                Container(
                  margin: const EdgeInsets.only(bottom: 10),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF1F5F9),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Wrap(
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    spacing: 8,
                    runSpacing: 4,
                    children: [
                      Text(
                        '${_parsedRecords.length} Problems Recorded',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.bold,
                          color: Color(0xFF334155),
                        ),
                      ),
                      const Text(
                        'Tap row to expand',
                        style: TextStyle(
                          fontSize: 11,
                          fontStyle: FontStyle.italic,
                          color: Color(0xFF64748B),
                        ),
                      ),
                    ],
                  ),
                ),
                ..._parsedRecords.map((item) => _buildVisualRecordCard(item)),
              ] else
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF8F9FA),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Text(
                    _recordController.text,
                    style: const TextStyle(fontFamily: 'monospace', fontSize: 12),
                  ),
                ),
            ] else ...[
              // Raw PLAS Format View
              Container(
                decoration: BoxDecoration(
                  color: const Color(0xFF1E293B),
                  borderRadius: BorderRadius.circular(10),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.08),
                      blurRadius: 4,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                clipBehavior: Clip.antiAlias,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      color: const Color(0xFF0F172A),
                      child: Row(
                        children: [
                          Container(
                            width: 8,
                            height: 8,
                            decoration: const BoxDecoration(color: Color(0xFFFF5F56), shape: BoxShape.circle),
                          ),
                          const SizedBox(width: 5),
                          Container(
                            width: 8,
                            height: 8,
                            decoration: const BoxDecoration(color: Color(0xFFFFBD2E), shape: BoxShape.circle),
                          ),
                          const SizedBox(width: 5),
                          Container(
                            width: 8,
                            height: 8,
                            decoration: const BoxDecoration(color: Color(0xFF27C93F), shape: BoxShape.circle),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              'PLAS Verification String',
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                color: Color(0xFF94A3B8),
                                fontSize: 11,
                                fontFamily: 'monospace',
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(12),
                      child: SelectableText(
                        _recordController.text,
                        style: const TextStyle(
                          fontFamily: 'monospace',
                          fontSize: 12,
                          color: Color(0xFFF1F5F9),
                          height: 1.5,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
        Offstage(
          offstage: true,
          child: TextField(controller: _recordController),
        ),
      ],
    );
  }

  Widget _buildViewSwitchOption({
    required String label,
    required IconData icon,
    required bool isSelected,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(6),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: isSelected ? Colors.white : Colors.transparent,
          borderRadius: BorderRadius.circular(6),
          boxShadow: isSelected
              ? [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.06),
                    blurRadius: 3,
                    offset: const Offset(0, 1),
                  ),
                ]
              : null,
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 14,
              color: isSelected ? AppTheme.primary : const Color(0xFF64748B),
            ),
            const SizedBox(width: 5),
            Text(
              label,
              style: TextStyle(
                fontSize: 12,
                fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
                color: isSelected ? AppTheme.primary : const Color(0xFF64748B),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildVisualRecordCard(ParsedRecordItem item) {
    Color accColor = const Color(0xFF047857);
    Color accBg = const Color(0xFFECFDF5);
    Color accBorder = const Color(0xFFA7F3D0);

    if (item.accuracy < 60.0) {
      accColor = const Color(0xFFB91C1C);
      accBg = const Color(0xFFFEF2F2);
      accBorder = const Color(0xFFFECACA);
    } else if (item.accuracy < 100.0) {
      accColor = const Color(0xFFB45309);
      accBg = const Color(0xFFFFFBEB);
      accBorder = const Color(0xFFFDE68A);
    }

    final correctCount = item.answers.where((a) => a.isCorrect).length;

    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.02),
            blurRadius: 3,
            offset: const Offset(0, 1),
          ),
        ],
      ),
      child: Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        clipBehavior: Clip.antiAlias,
        child: Theme(
          data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
          child: ExpansionTile(
          dense: true,
          tilePadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 0),
          childrenPadding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
          leading: Container(
            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
            decoration: BoxDecoration(
              color: const Color(0xFFF1F5F9),
              borderRadius: BorderRadius.circular(6),
            ),
            child: Text(
              '#${item.problemId}',
              style: const TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 12,
                color: Color(0xFF334155),
              ),
            ),
          ),
          title: Text(
            item.problemName,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w600,
              color: Color(0xFF1E293B),
            ),
          ),
          trailing: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                '$correctCount/${item.answers.length}',
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF64748B),
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: accBg,
                  borderRadius: BorderRadius.circular(6),
                  border: Border.all(color: accBorder),
                ),
                child: Text(
                  '${item.accuracy.toStringAsFixed(1)}%',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                    color: accColor,
                  ),
                ),
              ),
            ],
          ),
          children: [
            if (item.timestamp.isNotEmpty) ...[
              Row(
                children: [
                  const Icon(Icons.access_time, size: 12, color: Color(0xFF94A3B8)),
                  const SizedBox(width: 4),
                  Text(
                    item.timestamp,
                    style: const TextStyle(
                      fontSize: 11,
                      color: Color(0xFF64748B),
                      fontFamily: 'monospace',
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
            ],
            // Answers Chips
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: item.answers.map((ans) {
                final isCorrect = ans.isCorrect;
                return Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: isCorrect ? const Color(0xFFECFDF5) : const Color(0xFFFEF2F2),
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(
                      color: isCorrect ? const Color(0xFF86EFAC) : const Color(0xFFFCA5A5),
                    ),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        isCorrect ? Icons.check_circle : Icons.cancel,
                        size: 13,
                        color: isCorrect ? const Color(0xFF16A34A) : const Color(0xFFDC2626),
                      ),
                      const SizedBox(width: 4),
                      Text(
                        ans.answer,
                        style: TextStyle(
                          fontFamily: 'monospace',
                          fontSize: 11.5,
                          fontWeight: FontWeight.bold,
                          color: isCorrect ? const Color(0xFF14532D) : const Color(0xFF7F1D1D),
                        ),
                      ),
                    ],
                  ),
                );
              }).toList(),
            ),
          ],
        ),
      ),
      ),
    );
  }
}
