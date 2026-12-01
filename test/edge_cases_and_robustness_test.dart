import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:verilog_plas/models/evaluation_result.dart';
import 'package:verilog_plas/screens/home_screen.dart';
import 'package:verilog_plas/screens/submission_screen.dart';
import 'package:verilog_plas/services/plas_evaluator_service.dart';
import 'package:verilog_plas/services/plas_storage_service.dart';
import 'package:verilog_plas/services/problem_repository.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() {
    HttpOverrides.global = null;
  });

  group('Comprehensive Edge Cases & Robustness Tests', () {
    setUp(() async {
      SharedPreferences.setMockInitialValues({});
      await PlasStorageService.clearRecords();
    });

    test('Student ID edge cases (spaces, symbols, r207clear)', () async {
      // Empty ID
      expect(await PlasStorageService.generateRecordText('   '), 'Fill in Student ID');

      // r207clear
      expect(await PlasStorageService.generateRecordText('r207clear'), 'Records cleared via r207clear');
      expect(await PlasStorageService.generateRecordText('R207CLEAR'), 'Records cleared via r207clear');

      // ID sanitization in filename
      final file1 = await PlasStorageService.saveRecordToFile(
        studentId: '130120/4012*&^',
        recordContent: 'test-content',
      );
      expect(file1.path.contains('130120_4012___'), isTrue);

      final file2 = await PlasStorageService.saveRecordToFile(
        studentId: '',
        recordContent: 'test-content',
      );
      expect(file2.path.contains('V_CH1_Student.txt'), isTrue);
    });

    test('Multiple attempts grouping: 1 vs 2 vs 10 attempts for same problem', () async {
      final p1 = (await ProblemRepository.getProblems()).first;

      // Attempt 1: all wrong
      final wrongAnswers = {for (final b in p1.inputs) b.index: 'incorrect_val'};
      final res1 = PlasEvaluatorService.evaluateProblem(
        problem: p1,
        userAnswers: wrongAnswers,
        now: DateTime(2026, 11, 30, 9, 0, 0),
      );
      await PlasStorageService.saveAttempt(res1);

      var allRecs = await PlasStorageService.getAllRecords();
      expect(allRecs.length, 1);

      // Attempt 2: partial
      final partialAnswers = Map<int, String>.from(wrongAnswers);
      partialAnswers[1] = p1.inputs.first.options.first;
      final res2 = PlasEvaluatorService.evaluateProblem(
        problem: p1,
        userAnswers: partialAnswers,
        now: DateTime(2026, 11, 30, 9, 15, 0),
      );
      await PlasStorageService.saveAttempt(res2);

      allRecs = await PlasStorageService.getAllRecords();
      expect(allRecs.length, 2);

      // Find 100% correct answers
      final correctAnswers = <int, String>{};
      for (final blank in p1.inputs) {
        for (final opt in blank.options) {
          if (PlasEvaluatorService.computeHash('$opt${p1.statement}${blank.index}') == blank.ansHash) {
            correctAnswers[blank.index] = opt;
            break;
          }
        }
      }

      // Attempt 3: 100% correct
      final res3 = PlasEvaluatorService.evaluateProblem(
        problem: p1,
        userAnswers: correctAnswers,
        now: DateTime(2026, 11, 30, 9, 30, 0),
      );
      await PlasStorageService.saveAttempt(res3);

      allRecs = await PlasStorageService.getAllRecords();
      expect(allRecs.length, 3);

      // Status confirmation
      final statusMap = await PlasStorageService.getProblemsStatus();
      expect(statusMap[p1.statement], ProblemStatus.completed);
    });

    testWidgets('SubmissionScreen renders without overflow on ultra narrow 280x500 screen',
        (WidgetTester tester) async {
      tester.view.physicalSize = const Size(280, 500);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      final p1 = (await ProblemRepository.getProblems()).first;
      final correctAnswers = <int, String>{};
      for (final blank in p1.inputs) {
        for (final opt in blank.options) {
          if (PlasEvaluatorService.computeHash('$opt${p1.statement}${blank.index}') == blank.ansHash) {
            correctAnswers[blank.index] = opt;
            break;
          }
        }
      }

      await PlasStorageService.saveAttempt(
        PlasEvaluatorService.evaluateProblem(
          problem: p1,
          userAnswers: correctAnswers,
          now: DateTime(2026, 11, 30, 10, 0, 0),
        ),
      );
      await PlasStorageService.saveAttempt(
        PlasEvaluatorService.evaluateProblem(
          problem: p1,
          userAnswers: correctAnswers,
          now: DateTime(2026, 11, 30, 10, 5, 0),
        ),
      );

      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(body: SubmissionScreen()),
        ),
      );
      await tester.pumpAndSettle();

      await tester.enterText(find.byType(TextField).first, '1301204012');
      await tester.pumpAndSettle();

      await tester.tap(find.widgetWithText(OutlinedButton, 'Show Record'));
      await tester.pumpAndSettle();

      // Ensure problem card exists and has 2 Attempts badge
      expect(find.text('#1'), findsOneWidget);
      expect(find.text('2 Attempts'), findsOneWidget);

      expect(tester.takeException(), isNull);
    });

    testWidgets('SubmissionScreen renders cleanly on tablet 768x1024 screen',
        (WidgetTester tester) async {
      tester.view.physicalSize = const Size(768, 1024);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      final p1 = (await ProblemRepository.getProblems()).first;
      final correctAnswers = <int, String>{};
      for (final blank in p1.inputs) {
        for (final opt in blank.options) {
          if (PlasEvaluatorService.computeHash('$opt${p1.statement}${blank.index}') == blank.ansHash) {
            correctAnswers[blank.index] = opt;
            break;
          }
        }
      }

      await PlasStorageService.saveAttempt(
        PlasEvaluatorService.evaluateProblem(
          problem: p1,
          userAnswers: correctAnswers,
          now: DateTime(2026, 11, 30, 10, 0, 0),
        ),
      );

      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(body: SubmissionScreen()),
        ),
      );
      await tester.pumpAndSettle();

      await tester.enterText(find.byType(TextField).first, '1301204012');
      await tester.pumpAndSettle();

      await tester.tap(find.widgetWithText(OutlinedButton, 'Show Record'));
      await tester.pumpAndSettle();

      expect(find.text('#1'), findsOneWidget);
      expect(find.text('1 Attempt'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('HomeScreen full navigation and EndScreen render with zero errors',
        (WidgetTester tester) async {
      tester.view.physicalSize = const Size(360, 640);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() => tester.view.resetPhysicalSize());

      await tester.pumpWidget(
        const MaterialApp(
          home: HomeScreen(),
        ),
      );
      await tester.pumpAndSettle();

      // Top bar TOP button
      expect(find.text('TOP'), findsOneWidget);
      await tester.tap(find.text('TOP'));
      await tester.pumpAndSettle();

      // Bottom nav bar: Submission
      await tester.tap(find.text('Submission'));
      await tester.pumpAndSettle();
      expect(find.text('Display your answer records'), findsOneWidget);

      // Bottom nav bar: End
      await tester.tap(find.text('End'));
      await tester.pumpAndSettle();
      expect(find.text('End & Session Overview'), findsOneWidget);

      expect(tester.takeException(), isNull);
    });
  });
}
