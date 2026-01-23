# Demos

Each demo should live in its own folder under `demos/` and include an `index.html` entry point.

Suggested structure:

```
demos/
  my-demo/
    index.html
    main.js
    styles.css
```

Add your module entry in the demo HTML:

```
<script type="module" src="./main.js"></script>
```

When you add a demo, register it in `demos/registry.json`:

```
{
  "demos": [
    {
      "id": "coyote-jump",
      "title": "Coyote Jump",
      "description": "Platformer jump grace period.",
      "path": "demos/coyote-jump/index.html",
      "tags": ["platformer", "movement"]
    }
  ]
}
```

The root `index.html` will read the registry and render the list automatically.

With Vite running, you can open a demo directly at:

```
http://localhost:5173/demos/my-demo/
```
