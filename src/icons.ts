import type { ImageAsset } from "nsh";
import alertSvg from "./icons/alert.svg";
import atSvg from "./icons/at.svg";
import barsSvg from "./icons/bars.svg";
import bellSvg from "./icons/bell.svg";
import boldSvg from "./icons/bold.svg";
import boltSvg from "./icons/bolt.svg";
import bookSvg from "./icons/book.svg";
import bookmarkSvg from "./icons/bookmark.svg";
import brainSvg from "./icons/brain.svg";
import branchSvg from "./icons/branch.svg";
import calSvg from "./icons/cal.svg";
import chartSvg from "./icons/chart.svg";
import checkSvg from "./icons/check.svg";
import chevDSvg from "./icons/chev-d.svg";
import chevLSvg from "./icons/chev-l.svg";
import chevRSvg from "./icons/chev-r.svg";
import chevUSvg from "./icons/chev-u.svg";
import clipSvg from "./icons/clip.svg";
import clockSvg from "./icons/clock.svg";
import cloudSvg from "./icons/cloud.svg";
import cmdSvg from "./icons/cmd.svg";
import codeSvg from "./icons/code.svg";
import coinsSvg from "./icons/coins.svg";
import commentSvg from "./icons/comment.svg";
import connectorSvg from "./icons/connector.svg";
import copySvg from "./icons/copy.svg";
import cpuSvg from "./icons/cpu.svg";
import crumbSvg from "./icons/crumb.svg";
import cursorSvg from "./icons/cursor.svg";
import dbSvg from "./icons/db.svg";
import dollarSvg from "./icons/dollar.svg";
import downSvg from "./icons/down.svg";
import downThumbSvg from "./icons/down-thumb.svg";
import editSvg from "./icons/edit.svg";
import eraserSvg from "./icons/eraser.svg";
import extSvg from "./icons/ext.svg";
import eyeSvg from "./icons/eye.svg";
import figmaSvg from "./icons/figma.svg";
import fileSvg from "./icons/file.svg";
import fileTextSvg from "./icons/file-text.svg";
import filterSvg from "./icons/filter.svg";
import fitSvg from "./icons/fit.svg";
import flagSvg from "./icons/flag.svg";
import folderSvg from "./icons/folder.svg";
import gaugeSvg from "./icons/gauge.svg";
import gearSvg from "./icons/gear.svg";
import globeSvg from "./icons/globe.svg";
import gridSvg from "./icons/grid.svg";
import gripSvg from "./icons/grip.svg";
import handSvg from "./icons/hand.svg";
import hashSvg from "./icons/hash.svg";
import headingSvg from "./icons/heading.svg";
import heartSvg from "./icons/heart.svg";
import historySvg from "./icons/history.svg";
import homeSvg from "./icons/home.svg";
import imageSvg from "./icons/image.svg";
import infoSvg from "./icons/info.svg";
import italicSvg from "./icons/italic.svg";
import keyboardSvg from "./icons/keyboard.svg";
import kubaiActivitySvg from "./icons/kubai-activity.svg";
import kubaiArrowLeftSvg from "./icons/kubai-arrow-left.svg";
import kubaiCircleSvg from "./icons/kubai-circle.svg";
import kubaiDownloadSvg from "./icons/kubai-download.svg";
import kubaiKeySvg from "./icons/kubai-key.svg";
import kubaiPlusCircleSvg from "./icons/kubai-plus-circle.svg";
import kubaiSplitSvg from "./icons/kubai-split.svg";
import kubaiXCircleSvg from "./icons/kubai-x-circle.svg";
import laptopSvg from "./icons/laptop.svg";
import lassoSvg from "./icons/lasso.svg";
import layersSvg from "./icons/layers.svg";
import linkSvg from "./icons/link.svg";
import listSvg from "./icons/list.svg";
import listOlSvg from "./icons/list-ol.svg";
import lockSvg from "./icons/lock.svg";
import logoutSvg from "./icons/logout.svg";
import mailSvg from "./icons/mail.svg";
import maxSvg from "./icons/max.svg";
import mergeSvg from "./icons/merge.svg";
import micSvg from "./icons/mic.svg";
import minusSvg from "./icons/minus.svg";
import monitorSvg from "./icons/monitor.svg";
import moonSvg from "./icons/moon.svg";
import moreSvg from "./icons/more.svg";
import okSvg from "./icons/ok.svg";
import paletteSvg from "./icons/palette.svg";
import panelSvg from "./icons/panel.svg";
import pauseSvg from "./icons/pause.svg";
import penSvg from "./icons/pen.svg";
import pinSvg from "./icons/pin.svg";
import playSvg from "./icons/play.svg";
import plusSvg from "./icons/plus.svg";
import prSvg from "./icons/pr.svg";
import quoteSvg from "./icons/quote.svg";
import reactSvg from "./icons/react.svg";
import redoSvg from "./icons/redo.svg";
import refreshSvg from "./icons/refresh.svg";
import rightSvg from "./icons/right.svg";
import rocketSvg from "./icons/rocket.svg";
import searchSvg from "./icons/search.svg";
import sendSvg from "./icons/send.svg";
import shapeSvg from "./icons/shape.svg";
import shieldSvg from "./icons/shield.svg";
import slashSvg from "./icons/slash.svg";
import slidersSvg from "./icons/sliders.svg";
import smileSvg from "./icons/smile.svg";
import sortSvg from "./icons/sort.svg";
import sparkSvg from "./icons/spark.svg";
import starSvg from "./icons/star.svg";
import stickySvg from "./icons/sticky.svg";
import stopSvg from "./icons/stop.svg";
import sunSvg from "./icons/sun.svg";
import tableSvg from "./icons/table.svg";
import targetSvg from "./icons/target.svg";
import termSvg from "./icons/term.svg";
import textSvg from "./icons/text.svg";
import trashSvg from "./icons/trash.svg";
import undoSvg from "./icons/undo.svg";
import unfoldSvg from "./icons/unfold.svg";
import upSvg from "./icons/up.svg";
import upThumbSvg from "./icons/up-thumb.svg";
import uploadSvg from "./icons/upload.svg";
import userSvg from "./icons/user.svg";
import usersSvg from "./icons/users.svg";
import volSvg from "./icons/vol.svg";
import wandSvg from "./icons/wand.svg";
import warnSvg from "./icons/warn.svg";
import waveSvg from "./icons/wave.svg";
import xSvg from "./icons/x.svg";

export type IconName =
  | "activity"
  | "alert"
  | "arrow-down"
  | "arrow-left"
  | "arrow-right"
  | "arrow-up"
  | "arrow-up-right"
  | "at"
  | "bars"
  | "bell"
  | "bold"
  | "bolt"
  | "book"
  | "bookmark"
  | "brain"
  | "branch"
  | "cal"
  | "calendar"
  | "chart"
  | "check"
  | "check-circle"
  | "chev-d"
  | "chev-l"
  | "chev-r"
  | "chev-u"
  | "chevron-down"
  | "chevron-left"
  | "chevron-right"
  | "chevron-up"
  | "circle"
  | "clip"
  | "clock"
  | "cloud"
  | "cmd"
  | "code"
  | "coins"
  | "command"
  | "comment"
  | "connector"
  | "copy"
  | "corner"
  | "cpu"
  | "crumb"
  | "cursor"
  | "database"
  | "db"
  | "dollar"
  | "dots"
  | "down"
  | "down-thumb"
  | "download"
  | "edit"
  | "eraser"
  | "ext"
  | "external"
  | "eye"
  | "figma"
  | "file"
  | "file-text"
  | "filter"
  | "fit"
  | "flag"
  | "folder"
  | "gauge"
  | "gear"
  | "globe"
  | "grid"
  | "grip"
  | "hand"
  | "hash"
  | "heading"
  | "heart"
  | "history"
  | "home"
  | "image"
  | "info"
  | "italic"
  | "key"
  | "keyboard"
  | "laptop"
  | "lasso"
  | "layers"
  | "link"
  | "list"
  | "list-ol"
  | "lock"
  | "logout"
  | "mail"
  | "max"
  | "merge"
  | "message"
  | "mic"
  | "minus"
  | "monitor"
  | "moon"
  | "more"
  | "ok"
  | "palette"
  | "panel"
  | "pause"
  | "pen"
  | "pin"
  | "paperclip"
  | "play"
  | "plus"
  | "plus-circle"
  | "pr"
  | "quote"
  | "react"
  | "redo"
  | "refresh"
  | "right"
  | "rocket"
  | "search"
  | "send"
  | "settings"
  | "shape"
  | "shield"
  | "slash"
  | "sliders"
  | "smile"
  | "sort"
  | "spark"
  | "sparkles"
  | "split"
  | "star"
  | "sticky"
  | "stop"
  | "sun"
  | "table"
  | "target"
  | "term"
  | "terminal"
  | "text"
  | "thumb-down"
  | "thumb-up"
  | "tools"
  | "trash"
  | "undo"
  | "unfold"
  | "up"
  | "up-thumb"
  | "upload"
  | "user"
  | "users"
  | "vol"
  | "volume"
  | "wand"
  | "warn"
  | "wave"
  | "x"
  | "x-circle"
  | "zap";

export type DesignmeIconName =
  | "alert"
  | "at"
  | "bars"
  | "bell"
  | "bold"
  | "bolt"
  | "book"
  | "bookmark"
  | "brain"
  | "branch"
  | "cal"
  | "chart"
  | "check"
  | "chev-d"
  | "chev-l"
  | "chev-r"
  | "chev-u"
  | "clip"
  | "clock"
  | "cloud"
  | "cmd"
  | "code"
  | "coins"
  | "comment"
  | "connector"
  | "copy"
  | "cpu"
  | "crumb"
  | "cursor"
  | "db"
  | "dollar"
  | "down"
  | "down-thumb"
  | "edit"
  | "eraser"
  | "ext"
  | "eye"
  | "figma"
  | "file"
  | "file-text"
  | "filter"
  | "fit"
  | "flag"
  | "folder"
  | "gauge"
  | "gear"
  | "globe"
  | "grid"
  | "grip"
  | "hand"
  | "hash"
  | "heading"
  | "heart"
  | "history"
  | "home"
  | "image"
  | "info"
  | "italic"
  | "keyboard"
  | "laptop"
  | "lasso"
  | "layers"
  | "link"
  | "list"
  | "list-ol"
  | "lock"
  | "logout"
  | "mail"
  | "max"
  | "merge"
  | "mic"
  | "minus"
  | "monitor"
  | "moon"
  | "more"
  | "ok"
  | "palette"
  | "panel"
  | "pause"
  | "pen"
  | "pin"
  | "play"
  | "plus"
  | "pr"
  | "quote"
  | "react"
  | "redo"
  | "refresh"
  | "right"
  | "rocket"
  | "search"
  | "send"
  | "shape"
  | "shield"
  | "slash"
  | "sliders"
  | "smile"
  | "sort"
  | "spark"
  | "star"
  | "sticky"
  | "stop"
  | "sun"
  | "table"
  | "target"
  | "term"
  | "text"
  | "trash"
  | "undo"
  | "unfold"
  | "up"
  | "up-thumb"
  | "upload"
  | "user"
  | "users"
  | "vol"
  | "wand"
  | "warn"
  | "wave"
  | "x";

/** Every icon is a self-contained SVG asset; aliases map the library's old names. */
export const ICON_ASSETS: Record<IconName, ImageAsset> = {
  alert: alertSvg,
  at: atSvg,
  bars: barsSvg,
  bell: bellSvg,
  bold: boldSvg,
  bolt: boltSvg,
  book: bookSvg,
  bookmark: bookmarkSvg,
  brain: brainSvg,
  branch: branchSvg,
  cal: calSvg,
  chart: chartSvg,
  check: checkSvg,
  "chev-d": chevDSvg,
  "chev-l": chevLSvg,
  "chev-r": chevRSvg,
  "chev-u": chevUSvg,
  clip: clipSvg,
  clock: clockSvg,
  cloud: cloudSvg,
  cmd: cmdSvg,
  code: codeSvg,
  coins: coinsSvg,
  comment: commentSvg,
  connector: connectorSvg,
  copy: copySvg,
  cpu: cpuSvg,
  crumb: crumbSvg,
  cursor: cursorSvg,
  db: dbSvg,
  dollar: dollarSvg,
  down: downSvg,
  "down-thumb": downThumbSvg,
  edit: editSvg,
  eraser: eraserSvg,
  ext: extSvg,
  eye: eyeSvg,
  figma: figmaSvg,
  file: fileSvg,
  "file-text": fileTextSvg,
  filter: filterSvg,
  fit: fitSvg,
  flag: flagSvg,
  folder: folderSvg,
  gauge: gaugeSvg,
  gear: gearSvg,
  globe: globeSvg,
  grid: gridSvg,
  grip: gripSvg,
  hand: handSvg,
  hash: hashSvg,
  heading: headingSvg,
  heart: heartSvg,
  history: historySvg,
  home: homeSvg,
  image: imageSvg,
  info: infoSvg,
  italic: italicSvg,
  keyboard: keyboardSvg,
  laptop: laptopSvg,
  lasso: lassoSvg,
  layers: layersSvg,
  link: linkSvg,
  list: listSvg,
  "list-ol": listOlSvg,
  lock: lockSvg,
  logout: logoutSvg,
  mail: mailSvg,
  max: maxSvg,
  merge: mergeSvg,
  mic: micSvg,
  minus: minusSvg,
  monitor: monitorSvg,
  moon: moonSvg,
  more: moreSvg,
  ok: okSvg,
  palette: paletteSvg,
  panel: panelSvg,
  pause: pauseSvg,
  pen: penSvg,
  pin: pinSvg,
  play: playSvg,
  plus: plusSvg,
  pr: prSvg,
  quote: quoteSvg,
  react: reactSvg,
  redo: redoSvg,
  refresh: refreshSvg,
  right: rightSvg,
  rocket: rocketSvg,
  search: searchSvg,
  send: sendSvg,
  shape: shapeSvg,
  shield: shieldSvg,
  slash: slashSvg,
  sliders: slidersSvg,
  smile: smileSvg,
  sort: sortSvg,
  spark: sparkSvg,
  star: starSvg,
  sticky: stickySvg,
  stop: stopSvg,
  sun: sunSvg,
  table: tableSvg,
  target: targetSvg,
  term: termSvg,
  text: textSvg,
  trash: trashSvg,
  undo: undoSvg,
  unfold: unfoldSvg,
  up: upSvg,
  "up-thumb": upThumbSvg,
  upload: uploadSvg,
  user: userSvg,
  users: usersSvg,
  vol: volSvg,
  wand: wandSvg,
  warn: warnSvg,
  wave: waveSvg,
  x: xSvg,
  activity: kubaiActivitySvg,
  "arrow-down": downSvg,
  "arrow-left": kubaiArrowLeftSvg,
  "arrow-right": rightSvg,
  "arrow-up": upSvg,
  "arrow-up-right": extSvg,
  calendar: calSvg,
  "check-circle": okSvg,
  "chevron-down": chevDSvg,
  "chevron-left": chevLSvg,
  "chevron-right": chevRSvg,
  "chevron-up": chevUSvg,
  circle: kubaiCircleSvg,
  command: cmdSvg,
  corner: quoteSvg,
  database: dbSvg,
  dots: moreSvg,
  download: kubaiDownloadSvg,
  external: extSvg,
  key: kubaiKeySvg,
  message: commentSvg,
  paperclip: clipSvg,
  "plus-circle": kubaiPlusCircleSvg,
  settings: gearSvg,
  sparkles: sparkSvg,
  split: kubaiSplitSvg,
  terminal: termSvg,
  "thumb-down": downThumbSvg,
  "thumb-up": upThumbSvg,
  tools: wandSvg,
  volume: volSvg,
  "x-circle": kubaiXCircleSvg,
  zap: boltSvg,
};
