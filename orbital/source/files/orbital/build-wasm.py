from pathlib import Path
import os
import subprocess
import sys

partition, output, _, runtime = map(Path, sys.argv[1:])
startup = Path(__file__).resolve().parent.parent / "tools" / "start.ll"
names = ("_start", "reset", "tick", "select_deck", "select_arm", "set_thrust", "set_rotator", "select_reentry", "camera_clip", "hud_code", "scenery_motion", "entry_flow", "project_visual", "forward_marker", "camera_mode", "globe_tiles", "reentry_shell", "reentry_visual", "input_key", "input_action", "input_clear", "input_release", "input_pointer", "input_stick", "input_status", "input_advance", "quality_adapt", "quality_plan", "quality_shadow", "hud_view", "equipment_activate", "network_status", "network_select", "network_shape", "debris_control", "debris_status", "debris_pose", "relay_effects", "relay_render_ready", "eva_leg_sample", "eva_boot_limit", "kit_status", "kit_take", "network_release", "network_route", "celestial_profile", "draw_plan", "sky_plan", "globe_request", "globe_retry", "material_profile", "avatar_grip", "avatar_approach", "avatar_facing", "avatar_mmu", "avatar_mmu_grasps", "avatar_elbow", "avatar_grasp_style", "avatar_training_wrist")
objects = []
for source, name in ((partition, "main.o"), (startup, "start.o"), (runtime, "runtime.o")):
    obj = output / name
    subprocess.run([os.environ.get("CLANG", "clang"), "--target=wasm32-wasi",
                    "-c", "-O2", "-x", "ir", str(source), "-o", str(obj)], check=True)
    objects.append(str(obj))
subprocess.run([os.environ.get("WASM_LD", "wasm-ld"), "--no-entry", "--allow-undefined",
                "--export-memory", "-z", "stack-size=8388608",
                *(f"--export={name}" for name in names), *objects, "-o", str(output / "main")],
               check=True)
