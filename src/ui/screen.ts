import Phaser from 'phaser';

/** 창 크기가 바뀔 때마다 부른다. 씬이 끝나면 함께 정리된다. */
export function onScreenResize(scene: Phaser.Scene, callback: () => void): void {
  scene.scale.on(Phaser.Scale.Events.RESIZE, callback);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    scene.scale.off(Phaser.Scale.Events.RESIZE, callback),
  );
}
