# Модели и эффекты 26.4

Список получен из приложенного архива через work/catalog26.py. Группировка по корневому типу items не учитывает отдельные ветви внутри обычных моделей. Включение в перечень означает, что поведение нужно сверять отдельно.

## Состояние клиента

- Частично работают лук, арбалет, щит, трезубец, подзорная труба, компас, часы, кисть, сундук и отделка брони. Не проверены все сочетания компонентов, позиции на земле и в руках.
- Проверить остальные ветви списка, начиная с удочки, компаса восстановления, рога, элитр, мешков и копий. Для компаса восстановления нет источника последней смерти. Для удочки и мешков сначала проверить состояние поплавка и содержимого.
- В WorldGen.java для Default используется WorldPresets.getNormalOverworld. Для мобов подключены базовые модели и расширен список стад. См. MOBS.md. Другие измерения и переходы через портал требуют данных симуляции.
- Есть предупреждение о неподвижной границе и эффект голода от двух продуктов. Проверить частицы и остальные эффекты. Отдельно нужны небо, туман и эффекты порталов при наличии соответствующего измерения.

## composite (17)

black_bed, blue_bed, brown_bed, cyan_bed, gray_bed, green_bed, light_blue_bed, light_gray_bed, lime_bed, magenta_bed, orange_bed, pink_bed, purple_bed, red_bed, straw_bed, white_bed, yellow_bed

## condition (7)

bow, compass, elytra, fishing_rod, goat_horn, shield, wolf_armor

## range_dispatch (2)

brush, recovery_compass

## select (71)

bee_nest, beehive, black_bundle, blue_bundle, brown_bundle, bundle, chainmail_boots, chainmail_chestplate, chainmail_helmet, chainmail_leggings, chest, clock, copper_boots, copper_chestplate, copper_golem_statue, copper_helmet, copper_leggings, copper_spear, crossbow, cyan_bundle, diamond_boots, diamond_chestplate, diamond_helmet, diamond_leggings, diamond_spear, exposed_copper_golem_statue, golden_boots, golden_chestplate, golden_helmet, golden_leggings, golden_spear, gray_bundle, green_bundle, iron_boots, iron_chestplate, iron_helmet, iron_leggings, iron_spear, leather_boots, leather_chestplate, leather_helmet, leather_leggings, light, light_blue_bundle, light_gray_bundle, lime_bundle, magenta_bundle, netherite_boots, netherite_chestplate, netherite_helmet, netherite_leggings, netherite_spear, orange_bundle, oxidized_copper_golem_statue, pink_bundle, purple_bundle, red_bundle, spyglass, stone_spear, test_block, trapped_chest, trident, turtle_helmet, waxed_copper_golem_statue, waxed_exposed_copper_golem_statue, waxed_oxidized_copper_golem_statue, waxed_weathered_copper_golem_statue, weathered_copper_golem_statue, white_bundle, wooden_spear, yellow_bundle

## special (51)

black_banner, black_shulker_box, blue_banner, blue_shulker_box, brown_banner, brown_shulker_box, conduit, copper_chest, creeper_head, cyan_banner, cyan_shulker_box, decorated_pot, dragon_head, ender_chest, exposed_copper_chest, gray_banner, gray_shulker_box, green_banner, green_shulker_box, light_blue_banner, light_blue_shulker_box, light_gray_banner, light_gray_shulker_box, lime_banner, lime_shulker_box, magenta_banner, magenta_shulker_box, orange_banner, orange_shulker_box, oxidized_copper_chest, piglin_head, pink_banner, pink_shulker_box, player_head, purple_banner, purple_shulker_box, red_banner, red_shulker_box, shulker_box, skeleton_skull, waxed_copper_chest, waxed_exposed_copper_chest, waxed_oxidized_copper_chest, waxed_weathered_copper_chest, weathered_copper_chest, white_banner, white_shulker_box, wither_skeleton_skull, yellow_banner, yellow_shulker_box, zombie_head

## Описания частиц (116)

В resources.py загружаются наборы bubble, splash, flame, smoke и lava. Частицы блоков и еды используют атлас поверхности. Перечень ниже включает уже подключённые наборы. Само наличие JSON не подтверждает источник события в симуляции.

ambient_entity_effect, angry_villager, ash, bubble, bubble_column_up, bubble_pop, campfire_cosy_smoke, campfire_signal_smoke, cherry_leaves, cloud, composter, copper_fire_flame

crimson_spore, crit, current_down, damage_indicator, dolphin, dragon_breath, dripping_dripstone_lava, dripping_dripstone_water, dripping_honey, dripping_lava, dripping_obsidian_tear, dripping_water

dust, dust_color_transition, dust_plume, effect, egg_crack, electric_spark, enchant, enchanted_hit, end_rod, entity_effect, explosion, falling_dripstone_lava

falling_dripstone_water, falling_dust, falling_honey, falling_lava, falling_nectar, falling_obsidian_tear, falling_spore_blossom, falling_water, firefly, firework, fishing, flame

flash, freezing, geyser_base, geyser_plume, geyser_poof, glow, glow_squid_ink, gust, happy_villager, heart, infested, instant_effect

landing_honey, landing_lava, landing_obsidian_tear, large_smoke, lava, mycelium, nautilus, note, noxious_gas, ominous_spawning, orange_poplar_leaves, pale_oak_leaves

pause_mob_growth, poof, portal, raid_omen, rain, red_poplar_leaves, reset_mob_growth, reverse_portal, scrape, sculk_charge, sculk_charge_pop, sculk_soul

shriek, small_flame, small_gust, smoke, sneeze, snowflake, sonic_boom, soul, soul_fire_flame, spit, splash, spore_blossom_air

squid_ink, sulfur_bubbles, sulfur_cube_goo, sweep_attack, tinted_leaves, totem_of_undying, trail, trial_omen, trial_spawner_detection, trial_spawner_detection_ominous, underwater, vault_connection

vibration, warped_spore, wax_off, wax_on, white_ash, white_smoke, witch, yellow_poplar_leaves

## 17 декабря 2026 · Стекло и верх поверхности жидкости

**Стык четырёх чанков.** Углы жидкости зависят от блоков по диагонали и по соседству уровнем выше. Временная сетка после правки теперь включает затронутые клетки жидкости во всех четырёх чанках. До исправления после снятия красного стекла на X=16/Z=16 юго-восточный угол соседней клетки оставался на 0,88789 блока вместо 0,85922 до фоновой перестройки. После правки четыре сценария проходят уже в первом кадре: снятие красного стекла, установка синего, добавление и удаление воды уровнем выше. Для обеих правок стекла итоговый и первый кадры после исправления совпали пиксельно. Все четыре итоговых кадра остались прежними. Серия быстрых правок проверена при ещё работающем фоновом задании: загружен меш последней правки, старая временная сетка больше не участвует в отрисовке.

**Текстура течения.** По `FlowingFluid.getFlow` и `FluidRenderer.tesselate` 26.4 верх потока берёт анимированный спрайт и поворачивает его по направлению течения. Неподвижная поверхность сохраняет полный спрайт покоя. На стыке чанков текстура течения сохраняет направление, а правка соседнего блока уровнем ниже её меняет уже в первом кадре. Проверены восток по обе стороны X=16, запад, юг, диагональ, покой, уклон за краем, стекло над уклоном и лава. Решатель течения, высота поверхности, освещение и движение игрока не менялись.

Проверки на Windows в изолированных профилях Edge 159 с RX 580 2048SP, Classic Flat, сид 123, 950×590, FOV 70, время 6000, без осадков. Water World сохранил плоскую поверхность и смену тумана при погружении, Snowy Kingdom сохранил снег на траве. Ошибок WebGL во время проверок не найдено.

    node work/graphics-agent-seam.cjs seam-after-uv --check
    node work/graphics-agent-flow.cjs uv-fixed --check

Снимки до исправлений: `work/graphics-agent-baseline-*` и `work/graphics-agent-uv-baseline-*`. После: `work/graphics-agent-seam-after-uv-*` и `work/graphics-agent-uv-fixed-*`. Проверки используют тестовые хуки и сверку с исходниками, без визуального сравнения с запущенной Java 26.4. Для заграждений у края используется классификация блоков браузерного порта, а не полный набор тегов `BLOCKS_FLUID_FLOW`; заболоченные блоки не покрыты.

## 17 декабря 2026 · Сосульки в нативном Default v2

Новые миры Default v2 отрисовывают сосульки по 20 вариантам оригинальных моделей 26.4: пять толщин, два направления и наличие крепления. Пересекающиеся плоскости используют прозрачность настоящей текстуры; прикреплённая модель содержит также тонкие боковые грани и колпачок. Состояние берётся из нативного чанка, а сохранённая правка блока имеет приоритет. Отдельная сетка сосулек не меняет форму их коллизий, правила водонаполнения, свет или добычу.

Windows, Edge 159 и RX 580 2048SP, новый нативный мир с сидом 123, блок (-14, 14, -2) в ледяной пещере. Состояние `attached=true,thickness=tip,vertical_direction=down,waterlogged=false`. При освещении временным факелом до исправления было три видимые грани камня-заглушки; после исправления из GPU прочитаны 11 видимых граней сосульки с тремя исходными текстурами и UV, совпавшими с моделями. Три из 14 граней закрыты окружающим плотным льдом. Все 20 вариантов проверены отдельно, включая разворот. На стартовых 13 отрисованных чанках остались неподдержанные модели других блоков. Рендер Java-клиента отдельно не запускался.

    node work/graphics-agent-icicle.cjs native-live --live --check
    node work/graphics-agent-icicle.cjs legacy-live --live --legacy

V1 по-прежнему запускается без параметра, а тестовое сохранение v1 с правкой блока открывается как v1 даже по адресу с `?generation=2`. Проверки проходят на случайном локальном порту в headless Edge с подавлением захвата курсора только в тестовом профиле. Снимки сравнения: `work/graphics-agent-native-lit-baseline-cave.png` и `work/graphics-agent-native-live-cave.png`.

## 17 декабря 2026 · Моховой ковёр в нативном Default v2

Моховой ковёр в нативных чанках использует оригинальную модель `block/carpet` высотой 1/16 блока и текстуру `block/moss_block` без биомной окраски. Контур остаётся тонким на стыках чанков. Нижняя грань не рисуется над сплошной опорой; боковые грани закрываются соседним ковром, снегом и сплошным блоком. Коллизии, возможность поставить ковёр и механика добычи не менялись.

Проверено в рабочем порте, Edge 159/RX 580, временный мир Default v2 с сидом 123, естественный ковёр (10, 0, -16) в `lush_caves`. В первом снимке это был каменный куб высотой 1. После правки из GPU прочитаны вершины на 0 и 0,0625 блока, две видимые грани, UV верхнего и бокового покрытия совпали с ассетами. Два соседних ковра, один из них через границу Z=-16, и соседний снег закрывают боковые грани. Повторно проверен запуск v1 и сохранение блока после открытия временного мира по адресу с `?generation=2`: мир остался v1. В тестах захват мыши отключён, ошибок WebGL нет.

    node work/graphics-agent-moss.cjs moss-live --live --check
    node work/graphics-agent-icicle.cjs legacy-after-moss --live --legacy

Кадры `work/graphics-agent-moss-baseline-carpet.png` и `work/graphics-agent-moss-live-carpet.png` сделаны в одной естественной пещере. Сверка сделана с моделями и исходниками 26.4, не с запущенным Java-клиентом.

## 17 декабря 2026 · Высокая трава и большой папоротник в нативном Default v2

Два блока больше не рисуются каменной заглушкой. Нижняя и верхняя половины выбирают свои оригинальные текстуры и двойные перекрёстные плоскости. Обе половины имеют один позиционный XZ-сдвиг по `Mth.getSeed` и используют цвет травы нижней клетки, включая смешивание соседних биомов на её высоте. Этот расчёт действует только для этих двух моделей в нативных чанках: глобальные цвета биомов, свет, туман, V1 и управление не изменены.

Проверено в рабочем порте, Edge 159/RX 580, временный мир Default v2 с сидом 123, радиус смешивания 2. У травы (7, 2, -9) обе половины получили RGB 131/181/140 по нижней клетке, хотя цвет при самостоятельной выборке на высоте верхней был бы 135/182/131. Искусственная смена биома верхней клетки не изменила вершины. Для папоротника (14, 64, -6) обе половины получили RGB 134/183/131. Для обоих растений проверены четыре грани на половину, UV, имена текстур и совпадение XZ-сдвига с проверкой арифметики в JVM. В том же прогоне сосулька сохранила 11 граней, моховой ковёр две; ошибок WebGL и захвата курсора нет.

    node work/graphics-agent-plants.cjs plants-live --live --check
    java work/graphics-agent-plant-offset.java 7 -9 14 -6

Кадры до: `work/graphics-agent-plants-baseline-tall_grass.png` и `work/graphics-agent-plants-baseline-large_fern.png`; после: `work/graphics-agent-plants-live-tall_grass.png` и `work/graphics-agent-plants-live-large_fern.png`. Проверялся цвет вершин до применения света. Отдельная шумовая модификация цвета болота не перенесена. На проверенной стартовой области осталось 13 неподдержанных моделей, в том числе светящийся лишайник и ледяной кристалл. Покадровая сверка с игровым клиентом Java остаётся открытой.

## 17 декабря 2026 · Обычная и цветущая азалии в Default v2

Два естественных куста вместо каменных заглушек используют общий шаблон `template_azalea` 26.4. Перенесены крона с нижней кромкой на 5/16 блока, наружные и внутренние стороны, две перекрёстные плоскости стебля и исходные текстуры обеих разновидностей. Дополнительной окраски нет. Все 11 задействованных файлов blockstate, моделей и PNG побайтово совпадают с установленным официальным JAR 26.4 (SHA1 `4c2bf9e253762186ec9d85a4583ace96caa2a82e`). Новое построение и исключение из отсечения соседних граней требуют нативного состояния, даже если в старой колонке встречается тот же ID. Коллизии, свет, настройки, ввод и формат сохранений не менялись.

Edge 159/RX 580, временный мир Default v2, сид 123, 950×590, FOV 70, время 6000, без дождя. В естественной пещере у обычной азалии (4, 18, -5) прочитано 12 граней, у цветущей (4, -2, -8) 13. Шаблон содержит 14 граней, закрытые плотными соседними блоками не попадают в отрисовку. В GPU сверены все использованные позиции, UV и три исходные текстуры каждого куста; до изменения обе позиции рисовались кубами с текстурой камня. Проверка рабочих файлов после совместного слияния с сундуками прошла без ошибок WebGL, в headless Edge с заблокированным захватом мыши и полноэкранным режимом. В проверенных 13 чанках осталось 11 других неподдержанных моделей. Водную механику, графические настройки и свет на этом шаге не проверяли; визуальной сверки с запущенным Java-клиентом не проводили.

    node work/graphics-agent-azalea.cjs azalea-live --live --check

Кадры на тех же позициях и с тем же направлением камеры: `work/graphics-agent-azalea-baseline-*.png` и `work/graphics-agent-azalea-live-*.png`.

## 17 декабря 2026 — Натуральные пещерные лианы в Default v2

Верхушка `cave_vines` и средняя секция `cave_vines_plant` используют четыре оригинальных сочетания модели и текстуры по свойству `berries`; возраст верхушки не меняет модель. В основе `block/cross`: две диагональные плоскости, видимые с обеих сторон, без верха и дна, UV от 0 до 1 и без подкраски. Все 11 задействованных файлов blockstate, моделей и PNG побайтно сверены с установленным официальным клиентом 26.4. Для нетронутых состояний V2 берётся экспортированный `BlockState.getLightEmission()`: 14 с ягодами, 0 без них. Прозрачность добавлена только в проход блочного света; прежние значения небесного света и его глобальный алгоритм оставлены, как были. Изменённый игроком блок не сохраняет нативную модель или источник света.

В изолированном headless Edge 159/RX 580 с сидом 123: (12, 10, -11) верхушка без ягод, (27, -22, -7) верхушка с ягодами, (12, 11, -11) секция без ягод. До правки на этих местах были каменные кубы. После неё для каждого из трёх блоков из GPU прочитаны четыре грани с проверенными позициями, UV и оригинальной текстурой. У верхушки с ягодами блочный свет стал 14, у пяти соседних клеток воздуха 13, как в нативном Java LightEngine. Sky у самой верхушки остался 0; все семь измерений небесного света на каждой точке остались прежними, что не подтверждает полное совпадение sky с Java. Проверка тёмного шва X=15/16 в обе стороны дала 13/14/13; без ягод, в v1 и после перекрытия источника блоком 0. На дневном шве sky остался [15,0,15]. Отдельно проверена четвёртая модель, секция с ягодами, через ресурсы и искусственный шов; в 13 просмотренных чанках естественной секции с ягодами не было. Рост, сбор ягод, столкновения и установка лиан не менялись. Повтор из рабочих файлов прошёл без JS/WebGL ошибок через одноразовый локальный порт. В тесте не было управления мышью, полноэкранного режима или доступа к пользовательским мирам.

    node work/graphics-agent-vines.cjs vines-block-stage
    node work/graphics-agent-vines.cjs vines-live --live

Кадры с одинаковой камерой: `work/graphics-agent-vines-block-stage-before-tip_berries.png` и `work/graphics-agent-vines-block-stage-after-tip_berries.png`. После этого этапа в проверенных 13 чанках осталось 9 других неподдержанных моделей, включая светящийся лишайник.


## 17 декабря 2026 — Светящийся лишайник на стенах, потолках и полу в Default v2

Модель `glow_lichen` собирается из точного multipart blockstate 26.4: по двусторонней плоскости на каждую отмеченную сторону. Плоскость нулевой толщины отстоит от прилегающей поверхности на **0,1/16 блока (0,00625)**, это не контур выбора Java толщиной 1/16. Текстура с прозрачными участками, повороты и UV lock взяты из оригинала. Если все флаги сторон выключены, официальный JSON всё равно запекает шесть двусторонних плоскостей (12 граней), но состояние не светит. Независимый Java-эталон из установленного 26.4, основной и отдельный контрольный Node-тесты сверили 128 комбинаций сторон и `waterlogged` и 3168 позиций с UV. Вода внутри такого блока, её уровень, распространение, столкновения и контур этим патчем не перенесены; проверка `waterlogged` относится только к геометрии лишайника. Рост и костная мука не менялись.

Нативное состояние передаёт блочное свечение 7 при наличии хотя бы одной стороны, 0 без них. Тёмные швы в обе стороны и независимый тест отрицательной границы проверили затухание; sky и V1 не меняются. Перекрытие камнем удаляет свет после штатного пересчёта. Временный Default v2 с сидом 123, headless Edge 159/RX 580: (4, 48, -11) потолочная плоскость, 2 грани; (-1, -28, 13) пол и восточная стена, 4 грани. Раньше это были каменные кубы. В GPU сверены UV и позиции с Java. В обеих естественных сценах получены 7 у лишайника и 6 у прилегающего воздуха, в точности по Java LightEngine; sky остался 0. Повторная проверка лиан с ягодами сохранила их текстуру и свечение 14. Отдельная проверка рабочего снимка прошла с теми же результатами. Проверки проходят без захвата мыши, fullscreen, JS/WebGL ошибок и реальных миров пользователя.

    python -B work/graphics-agent-lichen-probe.py
    node work/graphics-agent-lichen-model.mjs
    node work/graphics-agent-lichen.cjs lichen-stage
    node work/graphics-agent-lichen.cjs lichen-live --live
    node --no-warnings work/route-qa-lichen.cjs

Кадры `work/graphics-agent-lichen-stage-{before,after}-{one_face,many_faces}.png`. В 13 просмотренных чанках осталось 8 других неподдержанных моделей.


## 17 декабря 2026 — Большая капельница и её стебель в Default v2

Нативные `big_dripleaf` и `big_dripleaf_stem` теперь выбирают оригинальные модели по `facing` и `tilt`. У листа есть верх, низ, край, кончик и стебель, а отдельный стебель состоит из двух двусторонних плоскостей. Состояние `unstable` использует ровный лист, `partial` и `full` используют исходные наклоны −22,5° и −45°. Все 11 зависимостей побайтно сверены с установленным официальным 26.4. Из Java получен эталон `CuboidModel`, `CuboidRotation`, `FaceInfo` и UV для 20 вариантов; в Node проверены 40 комбинаций с обоими значениями `waterlogged`, 1664 пары вершина/UV, cull и текстуры. Это форма воды не добавляет: `waterlogged` здесь не меняет модель, вторичную жидкость не переносили. Столкновения, ходьба по листу, переключение наклона от сущности, редстоун, рост и V1 не менялись.

На RX 580 в изолированном headless Edge с сидом 123: (22, 20, 23) настоящий лист, 12 граней; (10, 15, 13) стебель, 4 грани. До правки оба выглядели кубами камня. GPU-позиции, UV и оригинальные текстуры совпали с нативными моделями. Обе естественные точки были сухими, лист был в состоянии `tilt=none`; наклонённые конфигурации проверялись через модельный эталон. Перед и после совпали измеренные значения небесного и блочного света возле обеих точек; рядом сохранились лианы с уровнем 14 и лишайник с уровнем 7. Замена листа камнем скрывает нативную модель. Отдельная проверка рабочего снимка прошла с тем же результатом. Тест без захвата мыши, fullscreen, JS/WebGL ошибок, пользовательских миров и перезапуска активного порта.

    python -B work/graphics-agent-dripleaf-probe.py
    node --no-warnings work/graphics-agent-dripleaf-model.mjs
    node work/graphics-agent-dripleaf.cjs dripleaf-stage
    node work/graphics-agent-dripleaf.cjs dripleaf-live --live

Кадры `work/graphics-agent-dripleaf-stage-{before,after}-{leaf,stem}.png`. В просмотренных 13 чанках осталось 6 неподдержанных моделей.


## 17 декабря 2026 — Три точные модели только в руке

Вид от первого лица для блока магмы и обычного скалк-сенсора использует оригинальные 3D-модели 26.4 с принятыми исходными рядами анимации: 3 кадра магмы и 16 кадров щупалец. Медный топор остаётся спрайтом, как в Java, но рендерится из оригинальной текстуры, а не сжатой GUI-иконки: 50 групп рёбер по альфа-контуру, толщина 1/16 блока. Модели и текстура выделены в отдельные данные руки, поэтому существующие иконки и дропы не заменяются. Анимационный цикл использует прежний загрузчик; точное сравнение его тайминга с Java не проводилось.

Подлинный `ItemTransform.apply` 26.4 дал 48 проверенных контрольных координат: три предмета, обе руки, восемь углов. В изолированном headless Edge/RX 580 GPU считал 36, 84 и 312 вершин соответственно, без ошибок и захвата мыши/экрана. Отдельно по сравнению со старой копией совпали RGBA иконок, 12 вершин дропа на предмет и все 2089/1550/1303 изменённых дропом пикселей на неподвижном ракурсе. Щит, трезубец и сундук сохранили свои 72/180/108 вершин. Проверка повторена на рабочем исходнике, пользовательские миры и запущенный порт не тронуты. Остальные замены 3D моделей и динамические модели в этот этап не входят.

    python -B work/graphics-agent-held-probe.py
    node work/graphics-agent-held-pose.mjs
    node work/graphics-agent-held-hand-only.cjs held-only-stage
    node work/graphics-agent-held-hand-only.cjs held-only-live --live

Кадры `work/graphics-agent-held-only-stage-{before,after}-{magma_block,sculk_sensor,copper_axe}-{left,right}.png`. Полная классификация прежних запасных путей сохранена в `work/graphics-agent-held-audit.json`.


### 17 декабря 2026 — Калиброванный скалк-сенсор и скалк-крикун в руке

В тот же проверенный путь первой персоны добавлена одна строка допуска двух исходных моделей 26.4. Калиброванный датчик использует 108 GPU-вершин и 16 кадров щупалец; крикун — 96 вершин и 10 кадров внутренней поверхности. Проверены обе руки, текстуры, выбор исходных поз и повтор из рабочих файлов на RX 580. В изолированной A/B-сцене побайтно совпали RGBA иконок и дропы: 12 вершин и соответственно 1550/1821 видимый пиксель. Специальные модели и игровой мир не менялись.

    python -B work/graphics-agent-held-sculk.py
    node work/graphics-agent-held-sculk.cjs held-sculk-stage
    node work/graphics-agent-held-sculk.cjs held-sculk-live --live


### Камнерез в руке: объём и диск из 26.4

Камнерез в рабочем порте выбирает оригинальную модель основания и диска только от первого лица (48 GPU-вершин в обеих руках вместо сплющенной GUI-иконки). Настоящие кадры пилы сменились по порядку 0 → 1 → 2 → 0, по одному тику, без интерполяции: исходные байты видимой пилы и изменение отрисованных пикселей проверены. A/B выполнен на одинаково зафиксированном GUI-атласе, поэтому замена общего атласа не смешивается с этим изменением. GUI и дроп совпали побайтно (дроп: 12 вершин и 1576 видимых пикселей), спецмодели не менялись. Временные сцены headless без захвата; сервер и миры пользователя не тронуты.

    node work/graphics-agent-held-stonecutter-live.cjs held-stonecutter-live

Кадры `work/graphics-agent-held-stonecutter-live-{before,after}-stonecutter-{left,right}.png`.


## 17 декабря 2026 · Полки, иконки и блоки Default v2

Дубовая и тополевая полки используют в руках модели с текстурами 32×32. В Edge проверены обе руки, чтение текстур с GPU, сохранение вида выпавшего предмета. В атласе изменены 6 ячеек ступеней и калиток из дуба, ели и берёзы. Сравнение пикселей подтвердило неизменность остальных 1 679 ячеек. В инвентаре Creative проверены все шесть и 11 контрольных иконок.

Для нативных состояний подключены ледяной кристалл, аметистовая друза и три размера бутонов, лиана и маленький каплелист. Сверка геометрии и UV с Java отдельно выполнена для лианы и маленького каплелиста. В проверенных девяти стартовых чанках сида 123 встретились шесть из семи видов. Для малого бутона проверены варианты модели в Node. Постановка, рост и взаимодействия этих растений и кристаллов здесь не проверялись.
