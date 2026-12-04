extends Node2D

const WEAPONS := [
	{"name":"BB탄", "damage":1.0, "mag":4, "cost":0, "rpm":60.0, "reload_per_round":0.1},
	{"name":"경찰용 리볼버", "damage":2.0, "mag":6, "cost":40, "rpm":50.0, "reload_per_round":0.1},
	{"name":"글록 자동권총", "damage":2.0, "mag":17, "cost":50, "rpm":75.0, "reload_per_round":0.1},
	{"name":"K2", "damage":3.0, "mag":30, "cost":100, "rpm":120.0, "reload_per_round":0.1},
	{"name":"AK-47", "damage":4.0, "mag":30, "cost":120, "rpm":110.0, "reload_per_round":0.1},
	{"name":"산탄총", "damage":5.0, "mag":4, "cost":150, "rpm":48.0, "reload_per_round":0.5},
	{"name":"K14 저격총", "damage":6.0, "mag":20, "cost":300, "rpm":30.0, "reload_per_round":0.1}
]
const PLAYER_WALK_TEXTURE: Texture2D = preload("res://assets/sprites/player_walk.png")
const PLAYER_SHOOT_TEXTURE: Texture2D = preload("res://assets/sprites/player_shoot.png")
const UNDEAD_WALK_TEXTURE: Texture2D = preload("res://assets/sprites/undead_walk.png")
const HORROR_BGM: AudioStreamOggVorbis = preload("res://assets/audio/horror_bgm.ogg")
const KOREAN_FONT: Font = preload("res://assets/fonts/NotoSansKR-VF.ttf")
const ZOMBIES := {
	"일반": {"hp":2.0,"attack":1.0,"def":1.0,"speed":29.0,"reward":1,"radius":15.0,"special":false},
	"탱커": {"hp":20.0,"attack":2.0,"def":0.1,"speed":15.0,"reward":5,"radius":24.0,"special":true},
	"헌터": {"hp":4.0,"attack":3.0,"def":0.6,"speed":29.0,"reward":3,"radius":14.0,"special":true},
	"스피터": {"hp":3.0,"attack":1.0,"def":0.9,"speed":0.0,"reward":3,"radius":15.0,"special":true},
	"부머": {"hp":6.0,"attack":1.0,"def":0.9,"speed":13.0,"reward":3,"radius":18.0,"special":true},
	"위치": {"hp":10.0,"attack":5.0,"def":0.5,"speed":36.0,"reward":4,"radius":14.0,"special":true},
	"조커": {"hp":5.0,"attack":1.0,"def":0.95,"speed":29.0,"reward":3,"radius":9.0,"special":true},
	"스모커": {"hp":4.0,"attack":3.0,"def":0.8,"speed":0.0,"reward":3,"radius":15.0,"special":true},
	"차저": {"hp":8.0,"attack":4.0,"def":0.3,"speed":32.0,"reward":4,"radius":16.0,"special":true}
}
const DEFENSES := [
	{"name":"가구 더미", "hp":100.0,"cost":35,"color":Color("#8b5e3c")},
	{"name":"철제 바리케이드", "hp":250.0,"cost":70,"color":Color("#607d8b")},
	{"name":"철문", "hp":400.0,"cost":110,"color":Color("#455a64")},
	{"name":"철조망", "hp":150.0,"cost":55,"color":Color("#a7b6ba")}
]
const PARTS := ["팔·다리", "몸통", "머리"]
const PART_MULT := [0.5, 1.0, 2.0]
const TUTORIAL_PAGES := [
	{"title":"조준과 사격", "lines":["PC: 클릭 1발 · 누른 채 드래그 연사", "모바일: 좀비 탭으로 조준·발사", "머리 피해 ×2 · 몸통 ×1", "팔다리 피해 ×0.5", "탄창이 비면 자동 장전", "화면 버튼 또는 R키로 수동 장전", "장전 중에는 사격할 수 없습니다."], "compact":["PC 클릭 1발 · 드래그 연사", "모바일: 좀비를 탭해 조준·발사", "머리 ×2 · 몸통 ×1", "팔다리 ×0.5", "탄창이 비면 자동 장전", "장전 버튼 또는 R키로 수동 장전", "장전 중 사격 불가"]},
	{"title":"웨이브와 생존", "lines":["일반 웨이브 20초 · 하드 30초", "좀비가 플레이어에게 닿으면 게임 오버", "3스테이지부터 특수 좀비가 무작위 출현", "웨이브가 끝나면 남은 좀비가 사라집니다.", "게임 오버 후 재시작하면 1스테이지부터 진행합니다."], "compact":["일반 20초 · 하드 30초", "좀비가 플레이어에 닿으면", "게임 오버", "3스테이지부터 특수 좀비 출현", "웨이브 종료 시 남은 좀비 제거", "재시작 시 1스테이지부터"]},
	{"title":"상점과 장비", "lines":["웨이브 사이 10초간 처치 보상으로 장비를 삽니다.", "무기는 구매 즉시 교체되며, 다시 쓰려면 재구매합니다.", "방어 시설은 플레이어 앞에 종류별 한 개 설치합니다.", "파괴된 시설은 다음 상점에서 다시 구매할 수 있습니다.", "다음 웨이브 버튼을 누르면 바로 시작합니다."], "compact":["웨이브 뒤 10초간 상점", "처치 보상으로 장비 구매", "무기는 즉시 교체", "다시 쓰려면 재구매", "시설은 종류별 1개 설치", "파괴된 시설은 다음 상점에서", "다시 구매할 수 있습니다.", "다음 웨이브를 눌러 바로 시작"]}
]
const ZOMBIE_SPEED_SCALE := 0.85
const BG := Color("#101a20")
const PANEL := Color("#1c2c34")
const TEXT := Color("#e8f1f3")
const MUTED := Color("#a8bbc1")
const ACCENT := Color("#54d1a0")
const DANGER := Color("#ff6b6b")

var rng := RandomNumberGenerator.new()
var state := "title" # title, wave, shop, gameover
var tutorial_return_state := "title"
var tutorial_page := 0
var difficulty := "일반"
var stage := 1
var wave_seconds := 20.0
var phase_left := 20.0
var elapsed := 0.0
var spawn_clock := 0.0
var spawn_index := 0
var target_spawns := 30
var zombies: Array[Dictionary] = []
var defenses: Array[Dictionary] = []
var cash := 0
var selected_weapon := 0
var ammo := 4
var reload_left := 0.0
var shot_cooldown := 0.0
var player_hp := 100.0
var player_shot_flash_left := 0.0
var muted := false
var aim_point := Vector2(480, 360)
var aim_dragging := false
var last_special_spawn: Dictionary = {}
var event_text := ""
var event_left := 0.0
var kills := 0
var shots := 0
var hits := 0
var run_saved := false
var run_history: Array[Dictionary] = []
var draw_size := Vector2(960, 540)
var ui_scale := 1.0
var world_top := 80.0
var player_y := 465.0
var bgm_player: AudioStreamPlayer
var ui_layer: CanvasLayer
var native_hit_buttons: Array[Button] = []
var native_hit_index := 0

func _ready() -> void:
	rng.randomize()
	var saved_mute := ConfigFile.new()
	if saved_mute.load("user://settings.cfg") == OK:
		muted = bool(saved_mute.get_value("audio", "muted", false))
	_load_run_history()
	get_viewport().size_changed.connect(_on_resize)
	_on_resize()
	_create_native_hit_buttons()
	_setup_audio()
	queue_redraw()

func _create_native_hit_buttons() -> void:
	ui_layer = CanvasLayer.new()
	ui_layer.layer = 10
	add_child(ui_layer)
	var ui_root := Control.new()
	ui_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ui_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui_layer.add_child(ui_root)
	for i in range(24):
		native_hit_buttons.append(_make_native_button(ui_root))

func _make_native_button(parent: Control) -> Button:
	var button := Button.new()
	button.text = ""
	button.flat = true
	button.modulate = Color(1, 1, 1, 0)
	button.mouse_filter = Control.MOUSE_FILTER_STOP
	button.focus_mode = Control.FOCUS_NONE
	button.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	button.pressed.connect(_on_native_button_pressed.bind(button))
	parent.add_child(button)
	button.visible = false
	return button

func _on_native_button_pressed(button: Button) -> void:
	_dispatch_ui_action(str(button.get_meta("game_action", "")))

func _dispatch_ui_action(action: String) -> void:
	var pieces := action.split(":")
	match pieces[0]:
		"tutorial": _open_tutorial()
		"tutorial_close": _close_tutorial()
		"tutorial_prev": tutorial_page = maxi(0, tutorial_page - 1)
		"tutorial_next": tutorial_page = mini(2, tutorial_page + 1)
		"start":
			difficulty = "하드" if pieces.size() > 1 and pieces[1] == "hard" else "일반"
			_restart()
		"reload": _reload()
		"mute": _toggle_mute()
		"shop_weapon": _buy_weapon(int(pieces[1]))
		"shop_defense": _buy_defense(int(pieces[1]))
		"next":
			if state == "shop":
				stage += 1
				_start_wave()

func _setup_audio() -> void:
	var track := HORROR_BGM.duplicate() as AudioStreamOggVorbis
	track.loop = true
	bgm_player = AudioStreamPlayer.new()
	bgm_player.stream = track
	bgm_player.volume_db = -19.0
	add_child(bgm_player)

func _ensure_audio_started() -> void:
	if not muted and bgm_player != null and not bgm_player.playing:
		bgm_player.play()

func _toggle_mute() -> void:
	muted = not muted
	if bgm_player != null:
		if muted:
			bgm_player.stop()
		else:
			bgm_player.play()
	var cfg := ConfigFile.new()
	cfg.set_value("audio", "muted", muted)
	cfg.save("user://settings.cfg")

func _on_resize() -> void:
	draw_size = get_viewport_rect().size
	var window_width := maxi(1, get_window().size.x)
	ui_scale = maxf(1.0, draw_size.x / float(window_width))
	if _is_compact_view():
		player_y = draw_size.y - 132.0 * ui_scale
	elif get_window().size.y < 480:
		player_y = draw_size.y - 150.0 * ui_scale
	else:
		player_y = draw_size.y * 0.865
	world_top = draw_size.y * 0.16
	queue_redraw()

func _is_compact_view() -> bool:
	return get_window().size.x < 600 or get_window().size.y < 480

func _ui_size(value: float) -> float:
	return value * ui_scale

func _ui_font_size(value: int) -> int:
	return maxi(1, roundi(float(value) * ui_scale))

func _open_tutorial() -> void:
	if state != "tutorial":
		tutorial_return_state = state
		tutorial_page = 0
		state = "tutorial"
		queue_redraw()

func _close_tutorial() -> void:
	if state == "tutorial":
		state = tutorial_return_state
		queue_redraw()

func _process(delta: float) -> void:
	player_shot_flash_left = maxf(0.0, player_shot_flash_left - delta)
	if event_left > 0.0:
		event_left = maxf(0.0, event_left - delta)
	shot_cooldown = maxf(0.0, shot_cooldown - delta)
	if reload_left > 0.0:
		reload_left = maxf(0.0, reload_left - delta)
		if reload_left <= 0.0:
			ammo = int(WEAPONS[selected_weapon].mag)
			event_text = "장전 완료"
			event_left = 1.2
	if state == "wave":
		phase_left -= delta
		elapsed += delta
		spawn_clock -= delta
		if spawn_index < target_spawns and spawn_clock <= 0.0:
			_spawn_zombie()
			var average_interval := wave_seconds / float(target_spawns)
			spawn_clock = average_interval * rng.randf_range(0.82, 1.18)
		_update_zombies(delta)
		if phase_left <= 0.0:
			zombies.clear()
			_begin_shop()
	elif state == "shop":
		phase_left -= delta
		if phase_left <= 0.0:
			stage += 1
			_start_wave()
	queue_redraw()

func _spawn_zombie() -> void:
	spawn_index += 1
	var kind := "일반"
	if stage >= 3 and rng.randf() < (0.14 if difficulty == "일반" else 0.20):
		var choices := ["탱커", "헌터", "스피터", "부머", "위치", "조커", "스모커", "차저"]
		var eligible: Array[String] = []
		for candidate in choices:
			if float(last_special_spawn.get(candidate, -99.0)) + 1.0 <= elapsed:
				eligible.append(candidate)
		if not eligible.is_empty():
			kind = eligible[rng.randi_range(0, eligible.size() - 1)]
			last_special_spawn[kind] = elapsed
	var data: Dictionary = ZOMBIES[kind].duplicate(true)
	var world_scale := ui_scale if _is_compact_view() else 1.0
	var x := rng.randf_range(48.0 * world_scale, draw_size.x - 48.0 * world_scale)
	var pos := Vector2(x, world_top - 15.0 * world_scale)
	var limb := Rect2(pos + Vector2(-data.radius, -data.radius), Vector2(data.radius * 2.0, data.radius * 0.7))
	var torso := Rect2(pos + Vector2(-data.radius * 0.72, -data.radius * 0.25), Vector2(data.radius * 1.44, data.radius * 1.15))
	var head := Rect2(pos + Vector2(-data.radius * 0.45, -data.radius * 1.12), Vector2(data.radius * 0.9, data.radius * 0.78))
	zombies.append({"kind":kind,"hp":data.hp,"max_hp":data.hp,"attack":data.attack,"def":data.def,"speed":float(data.speed) * ZOMBIE_SPEED_SCALE * world_scale,"reward":data.reward,"radius":float(data.radius) * world_scale,"special":data.special,"pos":pos,"body":[limb,torso,head],"attack_clock":0.0,"windup":0.0,"jump_clock":rng.randf_range(2.5,5.0),"flash":0.0})

func _update_zombies(delta: float) -> void:
	var layer_targets: Array[Dictionary] = []
	for d in defenses:
		if d.hp > 0:
			layer_targets.append(d)
	layer_targets.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return float(a.y) > float(b.y))
	for i in range(zombies.size() - 1, -1, -1):
		var z: Dictionary = zombies[i]
		z.flash = maxf(0.0, z.flash - delta)
		z.attack_clock += delta
		var world_scale := ui_scale if _is_compact_view() else 1.0
		var target_y := player_y - 22.0 * world_scale
		var target_x := draw_size.x * 0.5
		var is_ranged: bool = z.kind == "스피터" or z.kind == "스모커"
		var target_defense: Dictionary = {}
		if not layer_targets.is_empty() and z.kind != "헌터":
			target_defense = layer_targets[0]
			target_y = float(target_defense.y) - 16.0
			target_x = float(target_defense.x)
		if z.speed > 0.0:
			if is_ranged and target_defense.is_empty():
				if absf(float(z.pos.y) - player_y + 30.0 * world_scale) > 125.0 * world_scale:
					z.pos.y += z.speed * delta
			else:
				var dir := Vector2(target_x - z.pos.x, target_y - z.pos.y).normalized()
				if z.kind == "헌터":
					z.jump_clock -= delta
					if z.jump_clock <= 0.0:
						z.pos += dir * 68.0 * world_scale
						z.jump_clock = rng.randf_range(3.0, 6.0)
				z.pos += dir * z.speed * delta
		if is_ranged:
			var attack_range := (270.0 if z.kind == "스피터" else 155.0) * world_scale
			if z.windup > 0.0:
				z.windup -= delta
				if z.windup <= 0.0:
					if not target_defense.is_empty():
						target_defense.hp -= z.attack
						_set_event("원거리 공격! %s 피해 %.0f" % [target_defense.kind, z.attack])
					else:
						player_hp -= z.attack
						_set_event("원거리 공격! 플레이어 피해 %.0f" % z.attack)
						if player_hp <= 0.0:
							_end_run()
							return
					z.attack_clock = 0.0
			elif z.pos.distance_to(Vector2(target_x, target_y)) < attack_range and z.attack_clock >= (3.2 if z.kind == "스피터" else 2.5):
				z.windup = 0.9 if z.kind == "스모커" else 0.35
				_set_event("%s 공격 전조" % z.kind)
		if target_defense.is_empty() and z.pos.distance_to(Vector2(draw_size.x * 0.5, player_y - 18.0 * world_scale)) < float(z.radius) + 28.0 * world_scale:
			_end_run()
			_set_event("플레이어가 좀비에게 접촉했습니다")
			return
		if not target_defense.is_empty() and z.pos.distance_to(Vector2(target_x, target_y)) < float(z.radius) + 19.0 * world_scale and z.attack_clock >= 0.9:
			target_defense.hp -= z.attack
			z.attack_clock = 0.0
			if target_defense.hp <= 0.0:
				_set_event("%s 파괴" % target_defense.name)
		if z.kind == "부머" and rng.randf() < delta / 9.0:
			_spawn_zombie_kind("일반", z.pos + Vector2(rng.randf_range(-10, 10), 8) * world_scale)
			_set_event("부머가 일반 좀비를 불렀습니다")
		if z.hp <= 0.0:
			cash += int(z.reward)
			kills += 1
			zombies.remove_at(i)

func _spawn_zombie_kind(kind: String, pos: Vector2) -> void:
	var data: Dictionary = ZOMBIES[kind]
	var world_scale := ui_scale if _is_compact_view() else 1.0
	zombies.append({"kind":kind,"hp":data.hp,"max_hp":data.hp,"attack":data.attack,"def":data.def,"speed":float(data.speed) * ZOMBIE_SPEED_SCALE * world_scale,"reward":data.reward,"radius":float(data.radius) * world_scale,"special":data.special,"pos":pos,"body":[],"attack_clock":0.0,"windup":0.0,"jump_clock":3.0,"flash":0.0})

func _damage_zombie(index: int, raw: float, direct_boomer := false) -> void:
	if index < 0 or index >= zombies.size():
		return
	var z: Dictionary = zombies[index]
	var amount := raw if direct_boomer else raw * float(z.def) * (2.0 if z.kind == "위치" else 1.0)
	z.hp -= amount
	z.flash = 0.16
	if z.hp <= 0.0:
		cash += int(z.reward)
		kills += 1
		if z.kind == "부머":
			var p: Vector2 = z.pos
			for j in range(zombies.size() - 1, -1, -1):
				if j < zombies.size() and zombies[j] != z and zombies[j].pos.distance_to(p) <= 82.0:
					_damage_zombie(j, 2.0, true)
		var current_index := zombies.find(z)
		if current_index >= 0:
			zombies.remove_at(current_index)

func _fire(at: Vector2) -> void:
	if state != "wave" or reload_left > 0.0 or shot_cooldown > 0.0 or ammo <= 0:
		return
	var w: Dictionary = WEAPONS[selected_weapon]
	ammo -= 1
	shots += 1
	player_shot_flash_left = 0.14
	shot_cooldown = 60.0 / float(w.rpm)
	aim_point = at
	var chosen := -1
	var chosen_part := -1
	var nearest := 1.0e20
	for i in range(zombies.size()):
		var z: Dictionary = zombies[i]
		var hit_part := -1
		var r := float(z.radius)
		var rel: Vector2 = at - z.pos
		var limb := Rect2(Vector2(-r, -r), Vector2(r * 2.0, r * 0.7))
		var torso := Rect2(Vector2(-r * 0.72, -r * 0.25), Vector2(r * 1.44, r * 1.15))
		var head := Rect2(Vector2(-r * 0.45, -r * 1.12), Vector2(r * 0.9, r * 0.78))
		if head.has_point(rel):
			hit_part = 2
		elif torso.has_point(rel):
			hit_part = 1
		elif limb.has_point(rel):
			hit_part = 0
		if hit_part >= 0 and z.pos.distance_to(at) < nearest:
			chosen = i
			chosen_part = hit_part
			nearest = z.pos.distance_to(at)
		if chosen < 0 and z.pos.distance_to(at) < float(z.radius) + 8.0:
			chosen = i
			chosen_part = 1
	if chosen >= 0:
		var raw: float = float(w.damage) * float(PART_MULT[chosen_part])
		var target_kind: String = zombies[chosen].kind
		if target_kind == "위치":
			raw *= 2.0
		_damage_zombie(chosen, raw)
		hits += 1
		_set_event("명중 · %s · %s" % [target_kind, PARTS[chosen_part]])
	else:
		_set_event("빗나감 · 탄 궤적")
	if ammo <= 0:
		_reload()

func _reload() -> void:
	if state != "wave" or reload_left > 0.0:
		return
	var w: Dictionary = WEAPONS[selected_weapon]
	var missing := int(w.mag) - ammo
	if missing <= 0:
		return
	reload_left = float(missing) * float(w.reload_per_round)
	_set_event("재장전 중 · %.1f초" % reload_left)

func _start_wave() -> void:
	state = "wave"
	wave_seconds = 30.0 if difficulty == "하드" else 20.0
	phase_left = wave_seconds
	elapsed = 0.0
	spawn_clock = 0.5
	spawn_index = 0
	last_special_spawn.clear()
	var normal_spawn_limit := 24 + mini(stage - 1, 3) * 2 + maxi(stage - 4, 0) * 2
	target_spawns = int(ceil(float(normal_spawn_limit) * (1.4 if difficulty == "하드" else 1.0)))
	zombies.clear()
	_set_event("스테이지 %d 시작" % stage)

func _begin_shop() -> void:
	state = "shop"
	phase_left = 10.0
	reload_left = 0.0
	ammo = int(WEAPONS[selected_weapon].mag)
	_set_event("웨이브 종료 · 남은 좀비 제거 · 구매 시간")

func _buy_weapon(index: int) -> void:
	var w: Dictionary = WEAPONS[index]
	if index == 0:
		return
	if cash < int(w.cost):
		_set_event("재화가 부족합니다")
		return
	cash -= int(w.cost)
	selected_weapon = index
	ammo = int(w.mag)
	reload_left = 0.0
	_set_event("%s 구매 · 자동 장착" % w.name)

func _buy_defense(index: int) -> void:
	var spec: Dictionary = DEFENSES[index]
	for d in defenses:
		if d.kind == spec.name and d.hp > 0.0:
			_set_event("이미 설치된 시설입니다 · 파괴 전 재구매 불가")
			return
	if cash < int(spec.cost):
		_set_event("재화가 부족합니다")
		return
	cash -= int(spec.cost)
	var layer_index := ["가구 더미", "철제 바리케이드", "철문", "철조망"].find(spec.name)
	var world_scale := ui_scale if _is_compact_view() else 1.0
	var y := player_y - 100.0 * world_scale - float(layer_index) * 34.0 * world_scale
	defenses.append({"kind":spec.name,"hp":spec.hp,"max_hp":spec.hp,"cost":spec.cost,"color":spec.color,"x":draw_size.x * 0.5,"y":y})
	_set_event("%s 전체 설치 · 내구도 %.0f" % [spec.name, spec.hp])

func _restart() -> void:
	stage = 1
	cash = 0
	player_hp = 100.0
	selected_weapon = 0
	ammo = int(WEAPONS[0].mag)
	reload_left = 0.0
	defenses.clear()
	zombies.clear()
	kills = 0
	shots = 0
	hits = 0
	run_saved = false
	_start_wave()
	_ensure_audio_started()

func _end_run() -> void:
	if state == "gameover":
		return
	state = "gameover"
	_set_event("플레이어가 좀비에게 접촉했습니다")
	_save_run_record()

func _load_run_history() -> void:
	var cfg := ConfigFile.new()
	if cfg.load("user://run_history.cfg") != OK:
		run_history.clear()
		return
	var loaded: Variant = cfg.get_value("history", "runs", [])
	if not loaded is Array:
		run_history.clear()
		return
	run_history.clear()
	for item in loaded:
		if item is Dictionary and item.has("difficulty") and item.has("stage") and item.has("kills") and item.has("seconds"):
			run_history.append(item)
		else:
			run_history.clear()
			return

func _save_run_record() -> void:
	if run_saved:
		return
	run_saved = true
	run_history.append({"difficulty":difficulty,"stage":stage,"kills":kills,"seconds":roundi(elapsed),"spawns":target_spawns,"timestamp":Time.get_datetime_string_from_system()})
	while run_history.size() > 100:
		run_history.pop_front()
	var cfg := ConfigFile.new()
	cfg.set_value("history", "runs", run_history)
	cfg.save("user://run_history.cfg")

func _set_event(message: String) -> void:
	event_text = message
	event_left = 1.8

func _unhandled_input(event: InputEvent) -> void:
	var local_event: InputEvent = make_input_local(event)
	if local_event is InputEventMouseMotion:
		aim_point = local_event.position
		if aim_dragging and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
			_fire(local_event.position)
	elif local_event is InputEventMouseButton and local_event.button_index == MOUSE_BUTTON_LEFT:
		if local_event.pressed:
			_ensure_audio_started()
			aim_dragging = true
			aim_point = local_event.position
			_fire(local_event.position)
		else:
			aim_dragging = false
	elif local_event is InputEventScreenTouch:
		if local_event.pressed:
			_ensure_audio_started()
			aim_point = local_event.position
			_fire(local_event.position)
	elif local_event is InputEventScreenDrag:
		aim_point = local_event.position
		if aim_dragging:
			_fire(local_event.position)

func _draw() -> void:
	native_hit_index = 0
	var s := draw_size
	draw_rect(Rect2(Vector2.ZERO, s), BG)
	_draw_header(s)
	if state == "title":
		_draw_title(s)
	elif state == "wave":
		_draw_world(s)
		_draw_combat_ui(s)
	elif state == "shop":
		_draw_world(s)
		_draw_shop(s)
	elif state == "gameover":
		_draw_world(s)
		_draw_gameover(s)
	elif state == "tutorial":
		_draw_tutorial(s)
	for i in range(native_hit_buttons.size()):
		native_hit_buttons[i].visible = i < native_hit_index

func _draw_header(s: Vector2) -> void:
	var compact := _is_compact_view()
	var scale := ui_scale if compact else 1.0
	var bar := Rect2(0, 0, s.x, 56.0 * scale)
	draw_rect(bar, PANEL)
	var tutorial_width := 64.0 if compact else 92.0
	var tutorial_x := s.x - (176.0 if compact else 204.0) * scale
	draw_string(KOREAN_FONT, Vector2(18.0 * scale, 24.0 * scale), "좀비 디펜스" if compact else "ZOMBIE DEFENSE  ·  GODOT WEB PROTOTYPE", HORIZONTAL_ALIGNMENT_LEFT, tutorial_x - 26.0 * scale, _ui_font_size(14), ACCENT)
	var controls_text := "탭: 조준·발사 · 재장전 버튼 사용" if compact else "PC: 마우스 조준·클릭/드래그 사격  ·  모바일: 탭 조준+발사  ·  R 또는 재장전 버튼"
	draw_string(KOREAN_FONT, Vector2(18.0 * scale, 45.0 * scale), controls_text, HORIZONTAL_ALIGNMENT_LEFT, s.x - 36.0 * scale if compact else tutorial_x - 26.0 * scale, _ui_font_size(10 if compact else 11), MUTED)
	_draw_button(Rect2(tutorial_x, 10.0 * scale, tutorial_width * scale, 34.0 * scale), "X" if state == "tutorial" else "?" if compact else "튜토리얼", Color("#395361"), "tutorial_close" if state == "tutorial" else "tutorial")
	var mute := Rect2(s.x - 104.0 * scale, 10.0 * scale, 92.0 * scale, 34.0 * scale)
	_draw_button(mute, "소리 켜짐" if not muted else "음소거", ACCENT if muted else Color("#395361"), "mute")

func _draw_title(s: Vector2) -> void:
	if s.y > s.x:
		_draw_mobile_title(s)
		return
	if get_window().size.y < 480:
		_draw_short_landscape_title(s)
		return
	var panel := Rect2(s.x * 0.13, s.y * 0.18, s.x * 0.74, s.y * 0.66)
	draw_rect(panel, PANEL)
	draw_rect(panel, Color("#395361"), false, 2)
	draw_string(KOREAN_FONT, Vector2(panel.position.x + 28, panel.position.y + 45), "끝없이 몰려오는 좀비를 막아라", HORIZONTAL_ALIGNMENT_LEFT, panel.size.x - 50, 26, TEXT)
	draw_string(KOREAN_FONT, Vector2(panel.position.x + 28, panel.position.y + 84), "웨이브 동안 사격하고, 사이 10초 동안 무기와 방어 시설을 구매합니다.", HORIZONTAL_ALIGNMENT_LEFT, panel.size.x - 50, 14, MUTED)
	draw_string(KOREAN_FONT, Vector2(panel.position.x + 28, panel.position.y + 120), "좀비 접촉 = 게임 오버 · 재시작하면 1스테이지부터 시작", HORIZONTAL_ALIGNMENT_LEFT, panel.size.x - 50, 14, DANGER)
	_draw_button(Rect2(panel.position.x + 28, panel.position.y + 155, 180, 54), "일반 난이도 · 20초", Color("#24604e"), "start:normal")
	_draw_button(Rect2(panel.position.x + 225, panel.position.y + 155, 180, 54), "하드 난이도 · 30초", Color("#713d46"), "start:hard")
	draw_string(KOREAN_FONT, Vector2(panel.position.x + 28, panel.position.y + 248), "3스테이지부터 특수 좀비 출현 · 탄약 무제한 · 탄창/재장전 관리", HORIZONTAL_ALIGNMENT_LEFT, panel.size.x - 50, 12, MUTED)
	draw_string(KOREAN_FONT, Vector2(panel.position.x + 28, panel.position.y + 278), "상단 튜토리얼 버튼에서 조작과 상점 규칙을 확인할 수 있습니다.", HORIZONTAL_ALIGNMENT_LEFT, panel.size.x - 50, 11, MUTED)

func _draw_short_landscape_title(s: Vector2) -> void:
	var panel := Rect2(14.0, 66.0, s.x - 28.0, s.y - 78.0)
	draw_rect(panel, PANEL)
	draw_rect(panel, Color("#395361"), false, 2.0)
	var x := panel.position.x + 18.0
	var width := panel.size.x - 36.0
	draw_string(KOREAN_FONT, Vector2(x, panel.position.y + 34.0), "끝없이 몰려오는 좀비를 막아라", HORIZONTAL_ALIGNMENT_LEFT, width, 20, TEXT)
	draw_string(KOREAN_FONT, Vector2(x, panel.position.y + 60.0), "웨이브에서 사격하고, 사이 10초 상점에서 무기와 방어 시설을 구매합니다.", HORIZONTAL_ALIGNMENT_LEFT, width, 11, MUTED)
	_draw_button(Rect2(x, panel.position.y + 78.0, panel.size.x * 0.42, 42.0), "일반 난이도 · 20초", Color("#24604e"), "start:normal")
	_draw_button(Rect2(panel.position.x + panel.size.x * 0.53, panel.position.y + 78.0, panel.size.x * 0.42, 42.0), "하드 난이도 · 30초", Color("#713d46"), "start:hard")
	draw_string(KOREAN_FONT, Vector2(x, panel.position.y + 144.0), "좀비 접촉 시 게임 오버 · 3스테이지부터 특수 좀비 등장", HORIZONTAL_ALIGNMENT_LEFT, width, 11, DANGER)
	draw_string(KOREAN_FONT, Vector2(x, panel.position.y + 170.0), "상단 튜토리얼에서 조작, 재장전, 웨이브와 상점 규칙을 확인할 수 있습니다.", HORIZONTAL_ALIGNMENT_LEFT, width, 10, MUTED)

func _draw_mobile_title(s: Vector2) -> void:
	var scale := ui_scale
	var panel := Rect2(12.0 * scale, 72.0 * scale, s.x - 24.0 * scale, s.y - 92.0 * scale)
	draw_rect(panel, PANEL)
	draw_rect(panel, Color("#395361"), false, 2.0 * scale)
	var x := panel.position.x + 16.0 * scale
	var width := panel.size.x - 32.0 * scale
	draw_string(KOREAN_FONT, Vector2(x, panel.position.y + 42.0 * scale), "끝없이 몰려오는", HORIZONTAL_ALIGNMENT_LEFT, width, _ui_font_size(20), TEXT)
	draw_string(KOREAN_FONT, Vector2(x, panel.position.y + 68.0 * scale), "좀비를 막아라", HORIZONTAL_ALIGNMENT_LEFT, width, _ui_font_size(20), TEXT)
	draw_string(KOREAN_FONT, Vector2(x, panel.position.y + 102.0 * scale), "웨이브에서 살아남고", HORIZONTAL_ALIGNMENT_LEFT, width, _ui_font_size(12), MUTED)
	draw_string(KOREAN_FONT, Vector2(x, panel.position.y + 122.0 * scale), "사이 10초 상점에서 장비를 사세요.", HORIZONTAL_ALIGNMENT_LEFT, width, _ui_font_size(12), MUTED)
	draw_string(KOREAN_FONT, Vector2(x, panel.position.y + 154.0 * scale), "좀비 접촉 시 게임 오버", HORIZONTAL_ALIGNMENT_LEFT, width, _ui_font_size(12), DANGER)
	var button_width := panel.size.x - 32.0 * scale
	_draw_button(Rect2(x, panel.position.y + 176.0 * scale, button_width, 48.0 * scale), "일반 난이도 · 20초", Color("#24604e"), "start:normal")
	_draw_button(Rect2(x, panel.position.y + 234.0 * scale, button_width, 48.0 * scale), "하드 난이도 · 30초", Color("#713d46"), "start:hard")
	draw_string(KOREAN_FONT, Vector2(x, panel.position.y + 318.0 * scale), "3스테이지부터 특수 좀비 출현", HORIZONTAL_ALIGNMENT_LEFT, width, _ui_font_size(11), MUTED)
	draw_string(KOREAN_FONT, Vector2(x, panel.position.y + 342.0 * scale), "탄창은 제한 · 탄약은 무제한", HORIZONTAL_ALIGNMENT_LEFT, width, _ui_font_size(11), MUTED)
	draw_string(KOREAN_FONT, Vector2(x, panel.position.y + 390.0 * scale), "상단 ? 버튼에서 튜토리얼을 볼 수 있어요.", HORIZONTAL_ALIGNMENT_LEFT, width, _ui_font_size(10), MUTED)

func _draw_tutorial(s: Vector2) -> void:
	draw_rect(Rect2(Vector2.ZERO, s), Color("#101a20"))
	var compact := _is_compact_view()
	var scale := ui_scale if compact else 1.0
	var panel := Rect2(14.0 * scale, 70.0 * scale, s.x - 28.0 * scale, s.y - 92.0 * scale)
	draw_rect(panel, PANEL)
	draw_rect(panel, Color("#4c6b75"), false, 2.0 * scale)
	var inset := (16.0 if compact else 30.0) * scale
	var text_width := panel.size.x - inset * 2.0
	var page: Dictionary = TUTORIAL_PAGES[tutorial_page]
	draw_string(KOREAN_FONT, Vector2(panel.position.x + inset, panel.position.y + 42.0 * scale), str(page.title), HORIZONTAL_ALIGNMENT_LEFT, text_width, _ui_font_size(20 if compact else 26), ACCENT)
	var lines: Array = page.compact if compact else page.lines
	var first_line_y := panel.position.y + (84.0 if compact else 104.0) * scale
	var line_gap := (29.0 if compact else 42.0) * scale
	for i in range(lines.size()):
		draw_string(KOREAN_FONT, Vector2(panel.position.x + inset, first_line_y + float(i) * line_gap), str(lines[i]), HORIZONTAL_ALIGNMENT_LEFT, text_width, _ui_font_size(12 if compact else 16), TEXT)
	var button_y := panel.position.y + panel.size.y - 54.0 * scale
	var button_gap := 8.0 * scale
	var button_width := (panel.size.x - inset * 2.0 - button_gap * 2.0) / 3.0
	_draw_button(Rect2(panel.position.x + inset, button_y, button_width, 40.0 * scale), "이전", Color("#455e68"), "tutorial_prev")
	_draw_button(Rect2(panel.position.x + inset + button_width + button_gap, button_y, button_width, 40.0 * scale), "%d / 3" % [tutorial_page + 1], Color("#31594c"), "tutorial_next")
	_draw_button(Rect2(panel.position.x + inset + (button_width + button_gap) * 2.0, button_y, button_width, 40.0 * scale), "닫기", Color("#713d46"), "tutorial_close")

func _draw_world(s: Vector2) -> void:
	var scale := ui_scale if _is_compact_view() else 1.0
	var arena_rect := Rect2(0, world_top, s.x, s.y - world_top)
	draw_rect(arena_rect, Color("#17252b"))
	for i in range(1, 6):
		var y := world_top + (s.y - world_top) * float(i) / 6.0
		draw_line(Vector2(0, y), Vector2(s.x, y), Color("#20343b"), scale)
	# Draw facilities farthest from player first: wire, door, barricade, furniture.
	for facility_name in ["철조망", "철문", "철제 바리케이드", "가구 더미"]:
		for d in defenses:
			if d.kind == facility_name and d.hp > 0:
				var ratio := clampf(float(d.hp) / float(d.max_hp), 0.0, 1.0)
				var facility_color: Color = d.color
				var rect := Rect2(16.0 * scale, float(d.y) - 10.0 * scale, s.x - 32.0 * scale, 20.0 * scale)
				draw_rect(rect, facility_color.darkened(0.55))
				draw_rect(Rect2(rect.position, Vector2(rect.size.x * ratio, rect.size.y)), facility_color)
				draw_string(KOREAN_FONT, Vector2(22.0 * scale, rect.position.y + 4.0 * scale), "%s  %.0f/%.0f" % [d.kind, d.hp, d.max_hp], HORIZONTAL_ALIGNMENT_LEFT, 180.0 * scale, _ui_font_size(10), TEXT)
	for z in zombies:
		_draw_zombie(z)
	var center := Vector2(s.x * 0.5, player_y)
	var player_texture := PLAYER_SHOOT_TEXTURE if player_shot_flash_left > 0.0 else PLAYER_WALK_TEXTURE
	var player_frame := int(elapsed * 8.0) % 4
	var player_angle := Vector2.UP.angle_to(aim_point - center)
	draw_set_transform(center, player_angle, Vector2(0.22 * scale, 0.22 * scale))
	draw_texture_rect_region(player_texture, Rect2(-137.5, -137.5, 275, 275), Rect2(player_frame * 275, 0, 275, 275))
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	draw_line(center + Vector2(7, -3) * scale, aim_point, Color(ACCENT, 0.4), scale)
	draw_arc(aim_point, 12.0 * scale, 0, TAU, 24, Color("#e5f6ee"), 2.0 * scale)
	draw_line(aim_point + Vector2(-18, 0) * scale, aim_point + Vector2(-7, 0) * scale, ACCENT, scale)
	draw_line(aim_point + Vector2(7, 0) * scale, aim_point + Vector2(18, 0) * scale, ACCENT, scale)

func _draw_zombie(z: Dictionary) -> void:
	var p: Vector2 = z.pos
	var r := float(z.radius)
	var scale := ui_scale if _is_compact_view() else 1.0
	var tint := Color("#b5d2a0")
	if z.kind == "탱커": tint = Color("#8a9773")
	elif z.kind == "헌터": tint = Color("#c89a78")
	elif z.kind == "스피터": tint = Color("#9cae66")
	elif z.kind == "부머": tint = Color("#b5a35e")
	elif z.kind == "위치": tint = Color("#d0a0c6")
	elif z.kind == "조커": tint = Color("#df8b7b")
	elif z.kind == "스모커": tint = Color("#91a9ad")
	elif z.kind == "차저": tint = Color("#c1876c")
	if z.flash > 0.0:
		tint = Color.WHITE
	var direction := Vector2(draw_size.x * 0.5 - p.x, player_y - p.y)
	var row := 0
	if absf(direction.x) > absf(direction.y):
		row = 1 if direction.x < 0.0 else 2
	elif direction.y < 0.0:
		row = 3
	var frame := int(elapsed * 8.0) % 6
	var source := Rect2(frame * 128 + 48, row * 128 + 44, 32, 44)
	var sprite_w := maxf(30.0 * scale, r * 2.8)
	var sprite_h := maxf(42.0 * scale, r * 3.5)
	draw_texture_rect_region(UNDEAD_WALK_TEXTURE, Rect2(p.x - sprite_w * 0.5, p.y - sprite_h * 0.56, sprite_w, sprite_h), source, tint)
	var bar_w := maxf(26.0 * scale, r * 2.0)
	draw_rect(Rect2(p.x - bar_w * 0.5, p.y - r - 13.0 * scale, bar_w, 4.0 * scale), Color("#452e30"))
	draw_rect(Rect2(p.x - bar_w * 0.5, p.y - r - 13.0 * scale, bar_w * clampf(float(z.hp) / float(z.max_hp), 0, 1), 4.0 * scale), Color("#ed6b68"))
	draw_string(KOREAN_FONT, p + Vector2(-32.0 * scale, r + 12.0 * scale), z.kind, HORIZONTAL_ALIGNMENT_CENTER, 64.0 * scale, _ui_font_size(10), TEXT)

func _draw_combat_ui(s: Vector2) -> void:
	_draw_bottom_panel(s)
	var compact := _is_compact_view()
	var scale := ui_scale if compact else 1.0
	var reload_rect := Rect2(s.x - (102.0 if compact else 152.0) * scale, s.y - (68.0 if compact else 74.0) * scale, (90.0 if compact else 132.0) * scale, (50.0 if compact else 54.0) * scale)
	_draw_button(reload_rect, "장전" if reload_left <= 0 else "%.1fs" % reload_left, Color("#455e68"), "reload")
	if event_left > 0:
		draw_string(KOREAN_FONT, Vector2(s.x * 0.5 - minf(120.0, s.x * 0.42), 73.0 * scale), event_text, HORIZONTAL_ALIGNMENT_CENTER, minf(240.0 * scale, s.x * 0.84), _ui_font_size(14), ACCENT)

func _draw_bottom_panel(s: Vector2) -> void:
	var compact := _is_compact_view()
	var scale := ui_scale if compact else 1.0
	var h := (90.0 if compact else 76.0) * scale
	draw_rect(Rect2(0, s.y - h, s.x, h), PANEL)
	var w: Dictionary = WEAPONS[selected_weapon]
	if compact:
		draw_string(KOREAN_FONT, Vector2(12.0 * scale, s.y - 60.0 * scale), "%d단계 · %s · 남은 %.0f초" % [stage, difficulty, phase_left], HORIZONTAL_ALIGNMENT_LEFT, s.x - 116.0 * scale, _ui_font_size(11), ACCENT)
		draw_string(KOREAN_FONT, Vector2(12.0 * scale, s.y - 34.0 * scale), "%s · 탄 %d/%d · $%d" % [w.name, ammo, w.mag, cash], HORIZONTAL_ALIGNMENT_LEFT, s.x - 116.0 * scale, _ui_font_size(10), TEXT)
	else:
		draw_string(KOREAN_FONT, Vector2(16, s.y - 50), "STAGE %d  ·  %s" % [stage, difficulty], HORIZONTAL_ALIGNMENT_LEFT, 190, _ui_font_size(14), ACCENT)
		draw_string(KOREAN_FONT, Vector2(16, s.y - 25), "남은 시간 %.1fs  ·  출현 %d/%d  ·  처치 %d" % [phase_left, spawn_index, target_spawns, kills], HORIZONTAL_ALIGNMENT_LEFT, 300, _ui_font_size(11), TEXT)
		draw_string(KOREAN_FONT, Vector2(330, s.y - 50), "%s  ·  피해 %.1f  ·  탄 %d/%d" % [w.name, w.damage, ammo, w.mag], HORIZONTAL_ALIGNMENT_LEFT, 320, _ui_font_size(14), TEXT)
		draw_string(KOREAN_FONT, Vector2(330, s.y - 25), "재화 $%d  ·  명중률 %.0f%%" % [cash, 100.0 * float(hits) / maxf(1.0, float(shots))], HORIZONTAL_ALIGNMENT_LEFT, 240, _ui_font_size(11), MUTED)

func _draw_shop(s: Vector2) -> void:
	_draw_bottom_panel(s)
	if _is_compact_view():
		_draw_mobile_shop(s)
		return
	var panel := Rect2(s.x * 0.07, s.y * 0.12, s.x * 0.86, s.y * 0.70)
	draw_rect(panel, Color("#101a20", 0.94))
	draw_rect(panel, Color("#4c6b75"), false, 1.0)
	draw_string(KOREAN_FONT, Vector2(panel.position.x + 16, panel.position.y + 26), "스테이지 사이 구매  ·  남은 시간 %.1f초  ·  보유 $%d" % [phase_left, cash], HORIZONTAL_ALIGNMENT_LEFT, panel.size.x - 30, _ui_font_size(16), ACCENT)
	draw_string(KOREAN_FONT, Vector2(panel.position.x + 16, panel.position.y + 47), "무기는 구매 즉시 교체됩니다. 방어 시설은 종류별 1회 설치이며 파괴 전 재구매할 수 없습니다.", HORIZONTAL_ALIGNMENT_LEFT, panel.size.x - 30, _ui_font_size(11), MUTED)
	var col_w := (panel.size.x - 42) / 4.0
	for i in range(WEAPONS.size()):
		var col := i % 4
		var row := floori(float(i) / 4.0)
		var rect := Rect2(panel.position.x + 12 + col * col_w, panel.position.y + 58 + row * 52, col_w - 6, 44)
		var w: Dictionary = WEAPONS[i]
		var afford := cash >= int(w.cost)
		_draw_button(rect, "%s  $%d" % [w.name, w.cost], Color("#31594c") if afford else Color("#35434a"), "shop_weapon:%d" % i, true)
	var def_y := panel.position.y + 171
	draw_string(KOREAN_FONT, Vector2(panel.position.x + 16, def_y - 4), "방어 시설 · 플레이어 앞부터 가구 더미 → 바리케이드 → 철문 → 철조망 순서", HORIZONTAL_ALIGNMENT_LEFT, panel.size.x - 30, _ui_font_size(11), MUTED)
	for i in range(DEFENSES.size()):
		var rect := Rect2(panel.position.x + 12 + i * col_w, def_y + 8, col_w - 6, 44)
		var d: Dictionary = DEFENSES[i]
		var owned := false
		for current in defenses:
			if current.kind == d.name and current.hp > 0.0: owned = true
		var label := "%s · HP %.0f · $%d" % [d.name, d.hp, d.cost] if not owned else "%s · 설치됨" % d.name
		_draw_button(rect, label, Color("#31594c") if cash >= int(d.cost) and not owned else Color("#35434a"), "shop_defense:%d" % i, true)
	for i in range(defenses.size()):
		var d: Dictionary = defenses[i]
		if d.hp <= 0.0:
			var rect := Rect2(panel.position.x + 14 + i * col_w, def_y + 59, col_w - 8, 20)
			_draw_button(rect, "%s 재구매 가능" % d.kind, Color("#584c31"), "")
	_draw_button(Rect2(s.x - 144, s.y - 142, 124, 42), "다음 웨이브", Color("#23634e"), "next")

func _draw_mobile_shop(s: Vector2) -> void:
	var scale := ui_scale
	var panel := Rect2(8.0 * scale, 62.0 * scale, s.x - 16.0 * scale, s.y - 158.0 * scale)
	draw_rect(panel, Color("#101a20", 0.96))
	draw_rect(panel, Color("#4c6b75"), false, 1.0)
	draw_string(KOREAN_FONT, Vector2(panel.position.x + 10.0 * scale, panel.position.y + 20.0 * scale), "상점 · %.0f초 · 보유 $%d" % [phase_left, cash], HORIZONTAL_ALIGNMENT_LEFT, panel.size.x - 20.0 * scale, _ui_font_size(13), ACCENT)
	draw_string(KOREAN_FONT, Vector2(panel.position.x + 10.0 * scale, panel.position.y + 38.0 * scale), "무기는 구매 즉시 교체됩니다.", HORIZONTAL_ALIGNMENT_LEFT, panel.size.x - 20.0 * scale, _ui_font_size(10), MUTED)
	var col_w := (panel.size.x - 28.0 * scale) / 2.0
	for i in range(WEAPONS.size()):
		var col := i % 2
		var row := floori(float(i) / 2.0)
		var rect := Rect2(panel.position.x + 8.0 * scale + col * col_w, panel.position.y + (48.0 + row * 37.0) * scale, col_w - 4.0 * scale, 33.0 * scale)
		var w: Dictionary = WEAPONS[i]
		var afford := cash >= int(w.cost)
		_draw_button(rect, "%s $%d" % [w.name, w.cost], Color("#31594c") if afford else Color("#35434a"), "shop_weapon:%d" % i, true)
	var def_y := panel.position.y + 204.0 * scale
	draw_string(KOREAN_FONT, Vector2(panel.position.x + 10.0 * scale, def_y), "방어 시설 · 앞부터 설치", HORIZONTAL_ALIGNMENT_LEFT, panel.size.x - 20.0 * scale, _ui_font_size(10), MUTED)
	for i in range(DEFENSES.size()):
		var col := i % 2
		var row := floori(float(i) / 2.0)
		var rect := Rect2(panel.position.x + 8.0 * scale + col * col_w, def_y + (7.0 + row * 37.0) * scale, col_w - 4.0 * scale, 33.0 * scale)
		var d: Dictionary = DEFENSES[i]
		var owned := false
		for current in defenses:
			if current.kind == d.name and current.hp > 0.0: owned = true
		var label := "%s $%d" % [d.name, d.cost] if not owned else "%s 설치됨" % d.name
		_draw_button(rect, label, Color("#31594c") if cash >= int(d.cost) and not owned else Color("#35434a"), "shop_defense:%d" % i, true)
	_draw_button(Rect2(panel.position.x + panel.size.x - 116.0 * scale, panel.position.y + panel.size.y - 45.0 * scale, 108.0 * scale, 36.0 * scale), "다음 웨이브", Color("#23634e"), "next", true)

func _draw_gameover(s: Vector2) -> void:
	var compact := _is_compact_view()
	var scale := ui_scale if compact else 1.0
	var panel := Rect2(12.0 * scale, s.y * 0.25, s.x - 24.0 * scale, s.y * 0.48) if compact else Rect2(s.x * 0.2, s.y * 0.26, s.x * 0.6, s.y * 0.45)
	draw_rect(panel, Color("#251d22", 0.96))
	draw_rect(panel, DANGER, false, 2.0 * scale)
	draw_string(KOREAN_FONT, Vector2(panel.position.x + 12.0 * scale, panel.position.y + 52.0 * scale), "GAME OVER", HORIZONTAL_ALIGNMENT_CENTER, panel.size.x - 24.0 * scale, _ui_font_size(30), DANGER)
	draw_string(KOREAN_FONT, Vector2(panel.position.x + 12.0 * scale, panel.position.y + 95.0 * scale), "스테이지 %d · 처치 %d · 획득 재화 $%d" % [stage, kills, cash], HORIZONTAL_ALIGNMENT_CENTER, panel.size.x - 24.0 * scale, _ui_font_size(11 if compact else 15), TEXT)
	draw_string(KOREAN_FONT, Vector2(panel.position.x + 12.0 * scale, panel.position.y + 125.0 * scale), "다시 시작하면 1스테이지부터 진행합니다.", HORIZONTAL_ALIGNMENT_CENTER, panel.size.x - 24.0 * scale, _ui_font_size(12), MUTED)
	_draw_button(Rect2(panel.position.x + panel.size.x * 0.14, panel.position.y + 150.0 * scale, panel.size.x * 0.72, 48.0 * scale), "처음부터 다시", Color("#24604e"), "start:normal")

func _draw_button(rect: Rect2, label: String, color: Color, action: String, small := false) -> void:
	if action != "":
		if native_hit_index < native_hit_buttons.size():
			var button := native_hit_buttons[native_hit_index]
			button.position = rect.position
			button.size = rect.size
			button.set_meta("game_action", action)
			button.visible = true
			native_hit_index += 1
	draw_rect(rect, color)
	var scale := ui_scale if _is_compact_view() else 1.0
	draw_rect(rect, Color("#ffffff", 0.16), false, scale)
	draw_string(KOREAN_FONT, rect.position + Vector2(8.0 * scale, rect.size.y * 0.62), label, HORIZONTAL_ALIGNMENT_CENTER, rect.size.x - 16.0 * scale, _ui_font_size(12 if small else 13), TEXT)

func _unhandled_key_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_R:
			_reload()
		elif event.keycode == KEY_M:
			_toggle_mute()
