import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:verilog_plas/models/problem.dart';
import 'package:verilog_plas/screens/problem_detail_screen.dart';
import 'package:verilog_plas/services/plas_evaluator_service.dart';
import 'package:verilog_plas/services/problem_repository.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  late List<Problem> problems;

  setUpAll(() {
    final file = File('assets/data/problems.json');
    expect(file.existsSync(), isTrue);
    problems = Problem.listFromJson(file.readAsStringSync());
    ProblemRepository.setCachedProblems(problems);
  });

  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  group('Detailed 22 Problems Layout & Anti-Overlapping Widget Tests', () {
    // Test on 3 different mobile screen widths: 320 (iPhone SE), 360 (Compact Android), 412 (Standard Android)
    final screenSizes = [
      const Size(320, 600), // Ultra-compact screen
      const Size(360, 640), // Standard small screen
      const Size(412, 892), // Modern smartphone screen
    ];

    for (final size in screenSizes) {
      testWidgets('Verify all 22 problems render with ZERO overlapping and ZERO overflow on screen size ${size.width}x${size.height}',
          (WidgetTester tester) async {
        tester.view.physicalSize = size;
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        for (int pIdx = 0; pIdx < problems.length; pIdx++) {
          final problem = problems[pIdx];

          await tester.pumpWidget(
            MaterialApp(
              home: ProblemDetailScreen(
                key: ValueKey('prob_${problem.id}_${size.width}'),
                problem: problem,
              ),
            ),
          );
          await tester.pump(const Duration(milliseconds: 50));

          // 1. Verify no exceptions on load
          expect(tester.takeException(), isNull,
              reason: 'Problem #${problem.id} should load without exception on ${size.width}x${size.height}');

          // 2. Test tapping options to ensure answer badges and chips never collide
          final chips = find.byType(ChoiceChip);
          final chipCount = chips.evaluate().length;
          if (chipCount > 0) {
            // Tap the first chip
            await tester.ensureVisible(chips.first);
            await tester.tap(chips.first);
            await tester.pump(const Duration(milliseconds: 50));

            // Verify no RenderFlex overflow after selecting an option
            expect(tester.takeException(), isNull,
                reason: 'Tapping choice chip on Problem #${problem.id} must not cause overflow');
          }

          // 3. Tap the Answer button and check evaluation display
          final answerButton = find.text('Answer');
          await tester.ensureVisible(answerButton);
          await tester.tap(answerButton);
          await tester.pumpAndSettle();

          // 4. Verify no RenderFlex overflow after evaluation
          expect(tester.takeException(), isNull,
              reason: 'Evaluating Problem #${problem.id} must not produce any RenderFlex overflow');

          // 4b. Verify all question boxes and code blank boxes fill identical full width
          // Page padding (16*2=32) + Card border (1*2=2) + Card padding (14*2=28) = 62
          final expectedInnerBoxWidth = size.width - 62.0;
          if (problem.questions.isNotEmpty) {
            for (int qNum = 1; qNum <= problem.questions.length; qNum++) {
              final qBoxWidth = tester.getSize(find.byKey(ValueKey('question_box_$qNum'))).width;
              expect(
                qBoxWidth,
                closeTo(expectedInnerBoxWidth, 0.5),
                reason: 'Problem #${problem.id} Q$qNum box width ($qBoxWidth) must equal full inner width ($expectedInnerBoxWidth)',
              );
            }
          }
          for (final inp in problem.inputs) {
            final blankFinder = find.byKey(ValueKey('blank_box_${inp.index}'));
            if (blankFinder.evaluate().isNotEmpty) {
              final bBoxWidth = tester.getSize(blankFinder).width;
              expect(
                bBoxWidth,
                closeTo(expectedInnerBoxWidth, 0.5),
                reason: 'Problem #${problem.id} Blank ${inp.index} box width ($bBoxWidth) must equal full inner width ($expectedInnerBoxWidth)',
              );
            }
          }

          // 5. Check geometry of ChoiceChips: no two chips should overlap
          final chipElements = chips.evaluate().toList();
          for (int i = 0; i < chipElements.length; i++) {
            final renderI = chipElements[i].findRenderObject() as RenderBox?;
            if (renderI == null || !renderI.hasSize || !renderI.attached) continue;
            final offsetI = renderI.localToGlobal(Offset.zero);
            final rectI = offsetI & renderI.size;

            for (int j = i + 1; j < chipElements.length; j++) {
              final renderJ = chipElements[j].findRenderObject() as RenderBox?;
              if (renderJ == null || !renderJ.hasSize || !renderJ.attached) continue;
              final offsetJ = renderJ.localToGlobal(Offset.zero);
              final rectJ = offsetJ & renderJ.size;

              // Only check overlap if they share the same parent card / general area
              if ((rectI.top - rectJ.top).abs() < 50) {
                // If they are on roughly the same horizontal line, their rectangles must not intersect
                final intersects = rectI.overlaps(rectJ);
                expect(
                  intersects,
                  isFalse,
                  reason: 'ChoiceChips in Problem #${problem.id} must not overlap! Rect1: $rectI, Rect2: $rectJ',
                );
              }
            }
          }
        }
      });
    }

    test('Exhaustive Answer & Hash Matrix Verification for all 22 Problems', () {
      int totalQuestions = 0;
      int totalBlanks = 0;

      for (final prob in problems) {
        expect(prob.inputs.isNotEmpty, isTrue);

        for (final blank in prob.inputs) {
          totalBlanks++;
          expect(blank.options.length >= 2, isTrue,
              reason: 'Problem #${prob.id} Blank [${blank.placeholder}] must have at least 2 options');

          // Ensure exactly one option matches SHA-256
          String? correctOption;
          int matchCount = 0;
          for (final opt in blank.options) {
            final hash = PlasEvaluatorService.computeHash('$opt${prob.statement}${blank.index}');
            if (hash == blank.ansHash) {
              matchCount++;
              correctOption = opt;
            }
          }

          expect(
            matchCount,
            1,
            reason: 'Problem #${prob.id} Blank [${blank.placeholder}] must have exactly 1 matching option! Found: $matchCount ($correctOption)',
          );
        }

        for (final q in prob.questions) {
          totalQuestions++;
          expect(q.text.trim().isNotEmpty, isTrue,
              reason: 'Problem #${prob.id} question text cannot be empty');
          expect(q.placeholder.isNotEmpty, isTrue);
          expect(q.options.isNotEmpty, isTrue);
        }
      }

      expect(totalBlanks, 132, reason: 'Total blanks across 22 problems should be 132');
      expect(totalQuestions > 0, isTrue);
    });
  });
}
