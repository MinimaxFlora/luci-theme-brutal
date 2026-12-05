# Bundled webfonts

Two webfonts ship with the theme:

| File | Family | Used for |
| --- | --- | --- |
| `GoogleSans-Regular.woff2` | Google Sans | `--br-font-sans` (body text) |
| `TypoGraphica.woff2` | TypoGraphica | `--br-font-display` (headings, wordmark) |

## Where they come from

Both files are reproduced verbatim from
[luci-theme-argon](https://github.com/jerrykuku/luci-theme-argon)'s
`htdocs/luci-static/argon/fonts/`. They are binary-identical to the files in
that repository.

## Why the Apache-2.0 license does not cover them

`LICENSE` grants the Apache License 2.0 over the **source code** of this
repository. Argon ships no license file for either font, and neither font is an
Apache-2.0 work:

- **Google Sans** is Google's proprietary brand typeface. It is not published
  under an open license, so Apache-2.0 grants no right to redistribute it.
- **TypoGraphica** is a third-party display face, commonly distributed as free
  for personal use only.

Keeping these files in the repository does not relicense them. They are listed
in [NOTICE](../../../../../NOTICE) under "Bundled assets not covered by the
Apache License 2.0".

## If you redistribute

If you ship this theme commercially, or bundle it into a firmware image, take
one of these routes:

1. Replace both files with an openly licensed webfont and update the
   `@font-face` rules in `../css/cascade.css`.
2. Keep the files but confirm your own redistribution right with each rights
   holder.
3. Delete the two files. The theme degrades gracefully — `--br-font-sans` and
   `--br-font-display` fall back to Inter, Helvetica Neue, Arial and the system
   sans-serif stack, and `@font-face` simply fails to load.

## Replacing them

`../css/cascade.css` defines the faces around line 3356:

```css
@font-face {
	font-family: "Google Sans";
	src: local("Google Sans"), local("GoogleSans-Regular"),
	     url("../fonts/GoogleSans-Regular.woff2") format("woff2");
```

Swap the `font-family` names and files, then update the `--br-font-sans` and
`--br-font-display` stacks near the top of the same file.
