extends Control

const PipeTileScript = preload("res://scripts/pipe_tile.gd")
const N := 1
const E := 2
const S := 4
const W := 8
const GRID := 5
const CLUE_COSTS := [10, 15, 20]

var level := 1
var coins := 0
var clues_used := 0
var rotations := 0
var tiles: Array = []
var level_won := false

var level_titles := [
    "Gravitasi dan tekanan hidrostatik",
    "Belokan dan kontinuitas aliran",
    "Membaca jalur tekanan",
    "Debit dan waktu pengisian",
    "Hambatan pada belokan pipa",
    "Tangki dan beda ketinggian",
    "Aliran melalui cabang",
    "Jalur efisien",
    "Tekanan menuju reservoir",
    "Tantangan instalasi air"
]
var science_notes := [
    "Tekanan hidrostatik bertambah seiring kedalaman: P = rho x g x h.",
    "Air mengalir melalui sambungan yang terbuka dan saling cocok.",
    "Jalur harus tersambung tanpa celah agar aliran mencapai tujuan.",
    "Debit adalah volume per waktu: Q = V/t.",
    "Belokan dan panjang pipa dapat menambah kehilangan tekanan.",
    "Perbedaan tinggi permukaan air menghasilkan perbedaan tekanan.",
    "Pada cabang, debit total mengikuti konservasi massa.",
    "Jalur sederhana dapat mengurangi kehilangan energi.",
    "Tekanan sumber harus mengatasi beda tinggi dan hambatan.",
    "Gabungkan konsep tekanan, debit, dan kontinuitas aliran."
]
var clue_text := [
    "Amati posisi sumber dan tujuan. Cari pipa yang membentuk jalur berkesinambungan.",
    "Setiap ujung pipa harus bertemu dengan ujung pipa tetangganya.",
    "Putar pipa di jalur utama sampai sambungan dari sumber ke tujuan terbuka."
]

var coin_label: Label
var level_label: Label
var question_label: Label
var science_label: Label
var grid_box: GridContainer
var status_label: Label
var clue_label: Label
var clue_button: Button
var run_button: Button
var next_button: Button
var rotation_label: Label

func _ready() -> void:
    _load_save()
    _build_ui()
    _load_level()

func _build_ui() -> void:
    var bg := ColorRect.new()
    bg.color = Color("#091827")
    bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    add_child(bg)

    var margin := MarginContainer.new()
    margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    margin.add_theme_constant_override("margin_left", 18)
    margin.add_theme_constant_override("margin_right", 18)
    margin.add_theme_constant_override("margin_top", 22)
    margin.add_theme_constant_override("margin_bottom", 18)
    add_child(margin)

    var layout := VBoxContainer.new()
    layout.add_theme_constant_override("separation", 10)
    margin.add_child(layout)

    var header := HBoxContainer.new()
    layout.add_child(header)
    var title := Label.new()
    title.text = "PIPE PUZZLE"
    title.add_theme_font_size_override("font_size", 28)
    title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    header.add_child(title)

    var coin_icon := TextureRect.new()
    coin_icon.texture = load("res://assets/gold_coin_water_drop.svg")
    coin_icon.custom_minimum_size = Vector2(36, 36)
    coin_icon.expand_mode = TextureRect.EXPAND_FIT_WIDTH_PROPORTIONAL
    coin_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
    header.add_child(coin_icon)

    coin_label = Label.new()
    coin_label.add_theme_font_size_override("font_size", 21)
    coin_label.add_theme_color_override("font_color", Color("#f5c542"))
    header.add_child(coin_label)

    level_label = Label.new()
    level_label.add_theme_font_size_override("font_size", 22)
    layout.add_child(level_label)

    question_label = Label.new()
    question_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    question_label.add_theme_font_size_override("font_size", 16)
    layout.add_child(question_label)

    grid_box = GridContainer.new()
    grid_box.columns = GRID
    grid_box.add_theme_constant_override("h_separation", 4)
    grid_box.add_theme_constant_override("v_separation", 4)
    grid_box.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
    layout.add_child(grid_box)

    rotation_label = Label.new()
    rotation_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    rotation_label.add_theme_color_override("font_color", Color("#9bb4c6"))
    layout.add_child(rotation_label)

    run_button = Button.new()
    run_button.text = "JALANKAN SIMULASI AIR"
    run_button.custom_minimum_size.y = 54
    run_button.pressed.connect(_run_simulation)
    layout.add_child(run_button)

    status_label = Label.new()
    status_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    status_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    status_label.add_theme_font_size_override("font_size", 16)
    layout.add_child(status_label)

    science_label = Label.new()
    science_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    science_label.add_theme_color_override("font_color", Color("#9fd8ef"))
    science_label.add_theme_font_size_override("font_size", 14)
    layout.add_child(science_label)

    clue_label = Label.new()
    clue_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    clue_label.add_theme_color_override("font_color", Color("#f5d78e"))
    layout.add_child(clue_label)

    var buttons := HBoxContainer.new()
    layout.add_child(buttons)
    clue_button = Button.new()
    clue_button.text = "GUNAKAN CLUE"
    clue_button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    clue_button.custom_minimum_size.y = 50
    clue_button.pressed.connect(_use_clue)
    buttons.add_child(clue_button)

    next_button = Button.new()
    next_button.text = "LEVEL BERIKUTNYA"
    next_button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    next_button.custom_minimum_size.y = 50
    next_button.pressed.connect(_next_level)
    buttons.add_child(next_button)

    var footer := Label.new()
    footer.text = "Ketuk pipa untuk memutar 90 derajat • Offline"
    footer.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    footer.add_theme_font_size_override("font_size", 11)
    footer.add_theme_color_override("font_color", Color("#7894a8"))
    layout.add_child(footer)

func _path_for_level(n: int) -> Array:
    match (n - 1) % 10:
        0:
            return [Vector2i(0,2), Vector2i(1,2), Vector2i(2,2), Vector2i(3,2), Vector2i(4,2)]
        1:
            return [Vector2i(0,2), Vector2i(1,2), Vector2i(1,1), Vector2i(2,1), Vector2i(3,1), Vector2i(3,2), Vector2i(4,2)]
        2:
            return [Vector2i(0,2), Vector2i(0,1), Vector2i(1,1), Vector2i(2,1), Vector2i(2,2), Vector2i(3,2), Vector2i(4,2)]
        3:
            return [Vector2i(0,2), Vector2i(1,2), Vector2i(1,3), Vector2i(2,3), Vector2i(3,3), Vector2i(3,2), Vector2i(4,2)]
        4:
            return [Vector2i(0,2), Vector2i(0,1), Vector2i(1,1), Vector2i(1,0), Vector2i(2,0), Vector2i(3,0), Vector2i(3,1), Vector2i(3,2), Vector2i(4,2)]
        5:
            return [Vector2i(0,2), Vector2i(1,2), Vector2i(2,2), Vector2i(2,3), Vector2i(3,3), Vector2i(4,3), Vector2i(4,2)]
        6:
            return [Vector2i(0,2), Vector2i(0,3), Vector2i(1,3), Vector2i(1,4), Vector2i(2,4), Vector2i(2,3), Vector2i(3,3), Vector2i(3,2), Vector2i(4,2)]
        7:
            return [Vector2i(0,2), Vector2i(1,2), Vector2i(1,1), Vector2i(2,1), Vector2i(2,0), Vector2i(3,0), Vector2i(3,1), Vector2i(3,2), Vector2i(4,2)]
        8:
            return [Vector2i(0,2), Vector2i(0,1), Vector2i(1,1), Vector2i(2,1), Vector2i(2,2), Vector2i(2,3), Vector2i(3,3), Vector2i(4,3), Vector2i(4,2)]
        _:
            return [Vector2i(0,2), Vector2i(1,2), Vector2i(1,3), Vector2i(2,3), Vector2i(2,2), Vector2i(3,2), Vector2i(3,1), Vector2i(4,1), Vector2i(4,2)]

func _direction(from: Vector2i, to: Vector2i) -> int:
    var d := to - from
    if d == Vector2i(0, -1): return N
    if d == Vector2i(1, 0): return E
    if d == Vector2i(0, 1): return S
    if d == Vector2i(-1, 0): return W
    return 0

func _load_level() -> void:
    for child in grid_box.get_children():
        child.queue_free()
    tiles.clear()
    clues_used = 0
    rotations = 0
    level_won = false
    run_button.disabled = false
    next_button.disabled = true

    var cells: Array = []
    for i in range(GRID * GRID):
        cells.append(0)
    var route: Array = _path_for_level(level)
    for j in range(route.size()):
        var p: Vector2i = route[j]
        var mask := 0
        if j > 0:
            mask |= _direction(p, route[j - 1])
        if j < route.size() - 1:
            mask |= _direction(p, route[j + 1])
        cells[p.y * GRID + p.x] = mask

    for i in range(GRID * GRID):
        var tile = PipeTileScript.new()
        tile.setup(i, cells[i], i == 10, i == 14)
        tile.tapped.connect(_on_tile_tapped)
        var turns := (i * 7 + level * 3) % 4
        for k in range(turns):
            tile.rotate_pipe()
        grid_box.add_child(tile)
        tiles.append(tile)

    level_label.text = "LEVEL %02d / 10" % level
    question_label.text = "TANTANGAN: " + level_titles[level - 1] + "\nHubungkan sumber S ke tujuan T. Putar pipa sampai sambungan cocok."
    science_label.text = "KONSEP SAINS: " + science_notes[level - 1]
    status_label.text = "Susun jalur, lalu jalankan simulasi."
    clue_label.text = "Clue: 3 per level. Harga: 10 / 15 / 20 Gold."
    _refresh_ui()

func _on_tile_tapped(index: int) -> void:
    if level_won:
        return
    tiles[index].rotate_pipe()
    rotations += 1
    rotation_label.text = "Putaran pipa: %d" % rotations

func _run_simulation() -> void:
    if _check_path():
        var reward := 20
        if clues_used == 0:
            reward += 10
        elif clues_used == 1:
            reward += 5
        coins += reward
        level_won = true
        run_button.disabled = true
        next_button.disabled = false
        status_label.text = "BERHASIL! Jalur air tersambung. +%d Gold Coin." % reward
        status_label.add_theme_color_override("font_color", Color("#67e6a5"))
        science_label.text += "\nHasil model: sambungan jalur terbuka. Tekanan nyata juga dipengaruhi beda tinggi dan hambatan."
        _save_game()
    else:
        status_label.text = "Belum berhasil. Periksa sambungan pipa dan coba lagi."
        status_label.add_theme_color_override("font_color", Color("#ff9d8e"))
    _refresh_ui()

func _check_path() -> bool:
    var visited := {10: true}
    var queue: Array = [10]
    var directions := [[N, Vector2i(0,-1), S], [E, Vector2i(1,0), W], [S, Vector2i(0,1), N], [W, Vector2i(-1,0), E]]
    while not queue.is_empty():
        var idx: int = queue.pop_front()
        if idx == 14:
            return true
        var x := idx % GRID
        var y := int(idx / GRID)
        for item in directions:
            var bit: int = item[0]
            var delta: Vector2i = item[1]
            var opposite: int = item[2]
            if tiles[idx].mask & bit:
                var nx := x + delta.x
                var ny := y + delta.y
                if nx >= 0 and nx < GRID and ny >= 0 and ny < GRID:
                    var ni := ny * GRID + nx
                    if (tiles[ni].mask & opposite) and not visited.has(ni):
                        visited[ni] = true
                        queue.append(ni)
    return false

func _use_clue() -> void:
    if level_won:
        return
    if clues_used >= 3:
        clue_label.text = "Batas 3 clue untuk level ini sudah tercapai."
        return
    var cost: int = CLUE_COSTS[clues_used]
    if coins < cost:
        clue_label.text = "Gold belum cukup. Butuh %d Gold." % cost
        return
    coins -= cost
    clues_used += 1
    clue_label.text = "CLUE %d: %s" % [clues_used, clue_text[clues_used - 1]]
    _save_game()
    _refresh_ui()

func _next_level() -> void:
    if not level_won:
        status_label.text = "Selesaikan level ini terlebih dahulu."
        return
    level += 1
    if level > 10:
        level = 1
    _save_game()
    _load_level()

func _refresh_ui() -> void:
    coin_label.text = " %d" % coins
    rotation_label.text = "Putaran pipa: %d" % rotations
    clue_button.text = "CLUE (%d/3) • %d Gold" % [clues_used, CLUE_COSTS[min(clues_used, 2)]]

func _save_game() -> void:
    var file := FileAccess.open("user://save.json", FileAccess.WRITE)
    if file:
        file.store_string(JSON.stringify({"coins": coins, "level": level}))

func _load_save() -> void:
    if FileAccess.file_exists("user://save.json"):
        var file := FileAccess.open("user://save.json", FileAccess.READ)
        if file:
            var data = JSON.parse_string(file.get_as_text())
            if data is Dictionary:
                coins = int(data.get("coins", 0))
                level = clampi(int(data.get("level", 1)), 1, 10)
