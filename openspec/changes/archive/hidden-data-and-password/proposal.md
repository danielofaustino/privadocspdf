# Hidden data and a password that covers everything

## Why

A review of what the tools leave inside the files found that a protected PDF could show link
addresses, comments and form values without the password, and that most tools carried along
text deleted in other editors.

## What changes

- The encryption library covers only streams. Before it runs, every text outside them moves
  to an object that it packs. The library itself is not modified.
- Every edited PDF is saved through `hidden-data.js`: unused objects are dropped, and what
  may be there on purpose is reported, with a button to remove it.
- Hidden layers and fields stay hidden. Unlock saves the whole document.

## Out of scope

- Removing hidden layers: it requires rewriting the content of the pages.
- Finding files already protected: they are on the devices of the users, so the tool shows a
  notice. Remove it after some months, with the one in Redact.

## Impact

- Specs: privacy, protection.
