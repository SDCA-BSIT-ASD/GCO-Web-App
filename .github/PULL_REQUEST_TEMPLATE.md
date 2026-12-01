## Summary

- Type: [Feature | Integration | Fix]
- Description: [In one sentence, describe the changes in this pull request.]
- Sub-Issue: [#123](https://url-to-github-sub-issue.com)

## Testing

[Describe the tests or checks you ran. Example list items are given below.]

- [X] Changes match the agreed API contract (if applicable).
- [X] Tests have been added or updated where needed.
- [X] Unit tests pass as expected based on the acceptance criteria.
- [X] [For Backend] API responds as expected, including error cases (400/403/409, etc.).
- [ ] [For Frontend] UI behaves as expected, including error states, and is tested against the real backend, not only the mock.
- [ ] [For Testing] Automated tests pass against the merged branch, and a manual testing screen recording is attached.

## Checklist

- [X] I ensured that my changes followed the project's conventions.
- [X] I reviewed my changes for unintended effects.
- [X] I kept the changes focused on the purpose of this pull request.
- [X] I checked that no secrets or sensitive data are included.

## Notes

- Request fields follow the contract (`email`, `program`) and are mapped to the model's `emailAddress` and `programName`. All responses use the `{ success, message, errors }` shape.
- `studentNumber` added, and is `unique` + `sparse`. Students share the `users` collection with employees, so a non-sparse unique index would fail to build.