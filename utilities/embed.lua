--[[
  embed.lua — pandoc Lua filter for building the Survey PDF in a single pass.

  It does three jobs so we no longer need to duplicate the whole book:

  1. Turns GitBook `{% embed url="..." %}` tags into a thumbnail image + link.
     Thumbnails are looked up in  $REPOROOT/video_embed_images/<key>.jpg
     where <key> identifies the video itself (youtube-<id>, vimeo-<id>, or
     link-<url-slug> for anything else; see thumb_key below, which must match
     thumbKey() in site/src/lib/survey.mjs). If the thumbnail is missing, it
     degrades gracefully to just the link — no broken image.

  2. Strips GitBook-only `{% hint %}` / `{% endhint %}` / `{% endembed %}`
     marker lines (their inner text is left in place).

  3. Rewrites every `.gitbook/assets/...` image path (markdown images AND raw
     <img>/<figure> HTML) to an absolute path, so it resolves no matter how deep
     the source file was nested.

  The build script (build_pdf.sh) concatenates all chapters into one file and
  injects `<!--EMBEDSTEM:<stem>-->` comments before each chapter; this filter
  just drops them.

  Requires the REPOROOT environment variable (build_pdf.sh sets it).
]]

local reporoot  = os.getenv("REPOROOT") or "."
local assetsabs = reporoot .. "/.gitbook/assets"
local thumbdir  = reporoot .. "/video_embed_images"

-- youtube-<id> / vimeo-<id> / link-<slug>; keep in sync with thumbKey() in site/src/lib/survey.mjs
local function thumb_key(url)
  local id = url:match('youtu%.be/([%w_%-]+)')
          or (url:find('youtube%.com') and (url:match('[?&]v=([%w_%-]+)')
              or url:match('youtube%.com/embed/([%w_%-]+)')
              or url:match('youtube%.com/shorts/([%w_%-]+)')))
  if id and #id >= 11 then return 'youtube-' .. id:sub(1, 11) end
  id = url:match('vimeo%.com/video/(%d+)') or url:match('vimeo%.com/(%d+)')
  if id then return 'vimeo-' .. id end
  local slug = url:gsub('^%a+://', ''):gsub('^[Ww][Ww][Ww]%.', ''):lower():gsub('[^a-z0-9]+', '-'):gsub('^%-+', ''):gsub('%-+$', '')
  return 'link-' .. (slug:sub(1, 60):gsub('%-+$', ''))
end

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
    if el.text:match('<!%-%-EMBEDSTEM:(.-)%-%->') then
      return {}            -- drop the chapter marker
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
    local inlines = {}
    local key = thumb_key(url)
    local thumb = thumbdir .. "/" .. key .. ".jpg"
    if file_exists(thumb) then
      table.insert(inlines, pandoc.Image({ pandoc.Str(key) }, thumb))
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
