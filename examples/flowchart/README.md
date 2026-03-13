# Example: User Registration Flowchart

A classic flowchart showing a user registration flow with validation, error handling, and email confirmation.

## What it demonstrates

- **Input / Output nodes** for start and end points
- **Process nodes** for each step in the flow
- **Decision node** for the form validation branch
- **Note node** (locked) as a diagram annotation
- **Mixed edge routing** — Bezier, Orthogonal, Smooth Step, and Straight edges
- **Animated edges** on the happy path
- **Edge labels** ("Yes", "No", "retry")

## How to load

1. Start the app (`npm run dev`)
2. Click the **⬆ Export** button in the toolbar
3. Choose **📂 Import JSON**
4. Select `examples/flowchart/diagram.json`

## Preview

```
[User Visits Page]
       ↓
[Show Sign-Up Form] ←──────────────────┐
       ↓                               │
[Submit Credentials]                   │ retry
       ↓                               │
  <Fields Valid?>──── No ──▶ [Show Errors]
       │
      Yes (animated)
       ↓
[Create Account]
       ↓
[Send Welcome Email]
       ↓
[Redirect to Dashboard]
```

## Editing tips

- Double-click any node to rename it
- Click an edge then open the Properties Panel (right sidebar) to change its routing or add a label
- The Note node is **locked** — unlock it in the Properties Panel if you want to move it
