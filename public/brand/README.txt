NaukriQ brand assets
====================

Colours (only two, plus the site's paper)
  Ink    #16180F   primary dark
  Lime   #C7EE6E   accent
  Cream  #F5F3ED   page paper (light lockup background only)

Files
  naukriq-mark.svg            primary mark: ink tile, lime N        (512x512 viewBox)
  naukriq-mark-dark.svg       dark-surface mark: lime tile, ink N
  naukriq-mark-mono.svg       mark with no tile, ink N on transparent
  naukriq-logo.svg            horizontal lockup, light backgrounds
  naukriq-logo-dark.svg       horizontal lockup, dark backgrounds
  naukriq-mark-16/32/48/180/192/512/1024.png   square exports of the mark
  avatar-1024.png             1024x1024 social avatar
  og-image.svg / og-image-1200x630.png         1200x630 share card

Notes
  - The wordmark is outlined (Inter Bold converted to paths), so the SVGs need no
    font installed and never reflow.
  - The mark reads at 16px: the N keeps a 58/512 stem width and the tile radius is
    112/512, so it stays legible in a browser tab.
  - Regenerate everything with: python3 scripts/brand/gen-brand.py
