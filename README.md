# Dash

## How to create the DOC?

Add the yaml frontmatter with fields =
1. `user-id`
2. `phone-number`

Then followed by the list of questions and answers in the format =

```
Q. [NMM] <question test>
A. <Answer>
```

Interleaved with newlines.
Each question has the format = `Q.` marker to suggest the starting of the question followed by another marker `[NMM]` where `N` is the number between 1 and 2 while `MM` indicates the number of the question. List of questions is under the `/static/hinge-prompts-and-questions.md`.

Sample question-answer list = 

```md
Q. [11] A random fact I love is…
A. A day on Venus is longer than a year on Venus. Space is weird.

Q. [166] I'm in my element when…
A. When I'm having long conversations that somehow turn into 3 AM.
```