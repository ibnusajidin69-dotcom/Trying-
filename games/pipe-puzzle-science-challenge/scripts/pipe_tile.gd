extends Control
class_name PipeTile

signal tapped(index: int)

var index: int = 0
var mask: int = 0
var active: bool = false
var is_source: bool = false
var is_target: bool = false
var rotation_steps: int = 0

const N := 1
const E := 2
const S := 4
const W := 8

func setup(tile_index: int, connections: int, source := false, target := false) -> void:
    index = tile_index
    mask = connections
    is_source = source
    is_target = target
    custom_minimum_size = Vector2(92, 92)
    mouse_filter = Control.MOUSE_FILTER_STOP
    queue_redraw()

func _gui_input(event: InputEvent) -> void:
    if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
        tapped.emit(index)
        accept_event()
    elif event is InputEventScreenTouch and event.pressed:
        tapped.emit(index)
        accept_event()

func rotate_pipe() -> void:
    mask = ((mask << 1) & 15) | ((mask >> 3) & 1)
    rotation_steps = (rotation_steps + 1) % 4
    queue_redraw()

func set_active(value: bool) -> void:
    active = value
    queue_redraw()

func _draw() -> void:
    var rect := Rect2(Vector2(3, 3), size - Vector2(6, 6))
    draw_rect(rect, Color("#15324a"), true)
    draw_rect(rect, Color("#2a506b"), false, 2.0)
    var center := size / 2.0
    var radius: float = minf(size.x, size.y) * 0.31
    var pipe_color := Color("#39c5f2") if active else Color("#9bb4c6")
    var points := {
        N: Vector2(center.x, center.y - radius),
        E: Vector2(center.x + radius, center.y),
        S: Vector2(center.x, center.y + radius),
        W: Vector2(center.x - radius, center.y)
    }
    for bit in [N, E, S, W]:
        if mask & bit:
            draw_line(center, points[bit], pipe_color, 13.0, true)
            draw_circle(points[bit], 7.0, pipe_color)
    draw_circle(center, 9.0, pipe_color)
    if is_source:
        draw_circle(center, 16.0, Color("#f5c542"))
        draw_string(ThemeDB.fallback_font, center + Vector2(-8, 5), "S", HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Color("#142333"))
    elif is_target:
        draw_circle(center, 16.0, Color("#67e6a5"))
        draw_string(ThemeDB.fallback_font, center + Vector2(-8, 5), "T", HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Color("#142333"))
