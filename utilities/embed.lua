--[[
  embed.lua — pandoc Lua filter for building the Survey PDF in a single pass.

  It does three jobs so we no longer need to duplicate the whole book:

  1. Turns GitBook `{% embed url="..." %}` tags into a thumbnail image + link.
     Thumbnails are looked up in  $REPOROOT/video_embed_images/<stem>_<n>.jpg
     where <stem> is the source .md filename and <n> is the embed's order in
     that file. If the thumbnail is missing (e.g. an embed added after the last
     thumbnail sweep), it degrades gracefully to just the link — no broken image.

  2. Strips GitBook-only `{% hint %}` / `{% endhint %}` / `{% endembed %}`
     marker lines (their inner text is left in place).

  3. Rewrites every `.gitbook/assets/...` image path (markdown images AND raw
     <img>/<figure> HTML) to an absolute path, so it resolves no matter how deep
     the source file was nested.

  The build script (build_pdf.sh) concatenates all chapters into one file and
  injects `<!--EMBEDSTEM:<stem>-->` comments before each chapter so this filter
  knows which file it is in (and can reset the per-file embed counter).

  Requires the REPOROOT environment variable (build_pdf.sh sets it).
]]

local reporoot  = os.getenv("REPOROOT") or "."
local assetsabs = reporoot .. "/.gitbook/assets"
local thumbdir  = reporoot .. "/video_embed_images"

local stem    = "unknown"  -- current chapter's filename stem
local counter = 0          -- embeds seen so far in the current chapter

local function file_exists(path)
  local f = io.open(path, "r")
  if f then f:close(); return true end
  return false
end

-- Point any .gitbook/assets reference inside raw HTML at the absolute folder.
local function fix_html(text)
  text = text:gsub('src="%.%./%.gitbook/assets/', 'src="' .. assetsabs .. '/')
  text = text:gsub('src="%.gitbook/assets/',      'src="' .. assetsabs .. '/')
  return text
end

-- Chapter markers + asset paths that arrive as raw HTML blocks.
function RawBlock(el)
  if el.format == "html" then
    local marker = el.text:match('<!%-%-EMBEDSTEM:(.-)%-%->')
    if marker then
      stem = marker
      counter = 0
      return {}            -- drop the marker itself
    end
    el.text = fix_html(el.text)
    return el
  end
  return nil
end

function RawInline(el)
  if el.format == "html" then
    el.text = fix_html(el.text)
    return el
  end
  return nil
end

-- Markdown images: ![](../.gitbook/assets/foo.jpg) -> absolute path.
function Image(el)
  if el.src:find('%.gitbook/assets/') then
    local base = el.src:match('([^/]+)$')
    el.src = assetsabs .. "/" .. base
    return el
  end
  return nil
end

-- Embeds and hint/endembed markers live in their own paragraphs.
local function process_block(el)
  local s = pandoc.utils.stringify(el)

  local url = s:match('{%%%s*embed%s+url="([^"]+)"')
  if url then
    counter = counter + 1
    local inlines = {}
    local thumb = thumbdir .. "/" .. stem .. "_" .. counter .. ".jpg"
    if file_exists(thumb) then
      table.insert(inlines, pandoc.Image({ pandoc.Str(stem .. "_" .. counter) }, thumb))
      table.insert(inlines, pandoc.Space())
    end
    table.insert(inlines, pandoc.Link({ pandoc.Str(url) }, url))
    -- keep an inline caption if the embed had one: {% embed .. %} caption {% endembed %}
    local caption = s:match('%%}%s*(.-)%s*{%%%s*endembed')
    if caption and caption:gsub('%s', '') ~= '' then
      table.insert(inlines, pandoc.Space())
      table.insert(inlines, pandoc.Emph({ pandoc.Str(caption) }))
    end
    return pandoc.Para(inlines)
  end

  -- lone GitBook marker lines -> drop (inner content is in other blocks)
  if s:match('{%%%s*endembed') or s:match('{%%%s*hint') or s:match('{%%%s*endhint') then
    return {}
  end

  return nil
end

Para  = process_block
Plain = process_block
