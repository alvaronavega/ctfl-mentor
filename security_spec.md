# Security Specification: CTFL Study Mentor

## Data Invariants
- Lessons must belong to a valid Module.
- Flashcards must belong to the user who created them (`userId` check).
- UserProgress can only be updated by the owner.
- Public modules/lessons are read-only for students, only admins (if defined) can write.

## The Dirty Dozen Payloads
1. **Identity Spoofing**: Attempt to create a flashcard with `userId` of another user.
2. **Ghost Field Injection**: Add `isAdmin: true` to a UserProgress document update.
3. **Orphaned Lesson**: Create a lesson under a non-existent Module ID.
4. **Illegal ID**: Use a 2KB string as a `moduleId`.
5. **State Shortcut**: Directly mark all lessons as `isRead: true` without completing quizzes.
6. **Negative Scoring**: Update `readinessScore` to `-10`.
7. **Time Travel**: Set `lastStudyDate` to a future timestamp.
8. **Resource Exhaustion**: Send a 1MB string in a flashcard `front` field.
9. **Private Breach**: Attempt to read another user's flashcards.
10. **Global Delete**: Attempt to delete the `/modules` collection.
11. **Admin Escalation**: Try to update a Module's title as a student.
12. **Incomplete Schema**: Create a Lesson missing the `quiz` field.

## Validation Strategy
- `isValidModule`: Verify title size and required fields.
- `isValidLesson`: Verify content structure and relation to module.
- `isValidFlashcard`: Strict ownership check (`userId == request.auth.uid`).
- `isValidProgress`: Strict ownership and value ranges (score 0-100).
