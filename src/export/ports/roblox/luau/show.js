// Luau: sparks and light, the film camera, and the module that a game calls.
export const sparks=String.raw`--!optimize 2
local Look = require(script.Parent.Look)
local Kit = require(script.Parent.Kit)

local M = Look.moments
local deep, body, glow = Look.deep, Look.body, Look.glow
local smooth = Kit.smooth

local Sparks = {}
Sparks.__index = Sparks

local function range(a, b)
	return NumberRange.new(a, b)
end

function Sparks.new(root, bird, holder, studs, tier)
	local self = setmetatable({ root = root, studs = studs, bird = bird, share = tier.sparks }, Sparks)
	local colors = Kit.colors(glow, body, deep)
	local fade = Kit.numbers({ { 0, 0 }, { 0.6, 0.15 }, { 1, 1 } })
	self.ground = Kit.anchor("Ground", root.CFrame, holder, Vector3.new(6.6 * studs, 0.2, 6.6 * studs))
	self.sky = Kit.anchor("Sky", root.CFrame, holder)
	self.feather = Kit.anchor("Feather", root.CFrame, holder)
	local center = Instance.new("Attachment")
	center.Parent = self.ground
	self.center = center
	local function spark(parent, options)
		options.Color, options.Transparency = colors, fade
		return Kit.emitter(parent, options)
	end
	local grain = Kit.numbers({ { 0, 0.16 * studs }, { 1, 0 } })
	self.rise = spark(self.ground, { Size = grain, Lifetime = range(1, 2.2), Speed = range(2 * studs, 4 * studs), Acceleration = Vector3.new(0, 1.2 * studs, 0), SpreadAngle = Vector2.new(20, 20), Drag = 0.6, EmissionDirection = Enum.NormalId.Top })
	self.shed = spark(bird.part, { Size = grain, Lifetime = range(0.8, 1.7), Speed = range(0.5 * studs, 2.5 * studs), Acceleration = Vector3.new(0, -1.6 * studs, 0), SpreadAngle = Vector2.new(180, 180), Drag = 1 })
	bird.part.Size = Vector3.new(5 * studs, 2 * studs, studs)
	self.trail = spark(self.feather, { Size = grain, Lifetime = range(0.6, 1.4), Speed = range(0.2 * studs, 1.2 * studs), Acceleration = Vector3.new(0, 0.8 * studs, 0), SpreadAngle = Vector2.new(180, 180) })
	local fast = Kit.numbers({ { 0, 0.3 * studs }, { 1, 0 } })
	self.burst = spark(bird.part, { Size = fast, Lifetime = range(0.7, 1.7), Speed = range(6 * studs, 22 * studs), Acceleration = Vector3.new(0, -4 * studs, 0), SpreadAngle = Vector2.new(180, 180), Drag = 2.4 })
	self.birth = spark(self.sky, { Size = Kit.numbers({ { 0, 0.7 * studs }, { 1, 0 } }), Lifetime = range(0.8, 2), Speed = range(18 * studs, 46 * studs), SpreadAngle = Vector2.new(180, 180), Drag = 1.8 })
	self.hit = spark(center, { Size = Kit.numbers({ { 0, 0.4 * studs }, { 1, 0 } }), Lifetime = range(0.8, 2.4), Speed = range(10 * studs, 34 * studs), Acceleration = Vector3.new(0, -14 * studs, 0), SpreadAngle = Vector2.new(75, 75), Drag = 0.8 })
	self.dust = Kit.emitter(center, {
		Texture = "rbxasset://textures/particles/smoke_main.dds",
		Color = Kit.colors(body:Lerp(deep, 0.4), Color3.fromRGB(52, 34, 28), Color3.fromRGB(20, 16, 15)),
		LightEmission = 0.15,
		Size = Kit.numbers({ { 0, 1.6 * studs }, { 1, 5.5 * studs } }),
		Transparency = Kit.numbers({ { 0, 0.45 }, { 0.4, 0.7 }, { 1, 1 } }),
		Lifetime = range(1.2, 2.4),
		Speed = range(5 * studs, 13 * studs),
		SpreadAngle = Vector2.new(85, 85),
		Rotation = range(0, 360),
		RotSpeed = range(-40, 40),
		Drag = 2.6,
	})
	self.flash = Kit.emitter(center, {
		Texture = if Kit.rich then Kit.address("Glow") else "rbxasset://textures/particles/sparkles_main.dds",
		Color = Kit.colors(glow, body),
		Size = Kit.numbers({ { 0, 5 * studs }, { 0.3, 20 * studs }, { 1, 14 * studs } }),
		Transparency = Kit.numbers({ { 0, 0.1 }, { 1, 1 } }),
		Lifetime = range(0.35, 0.4),
		Speed = range(0, 0),
		ZOffset = 4 * studs,
		Brightness = if Kit.rich then 1 else 3,
	})
	if Kit.rich then
		-- The ball of fire: billows that are thrown up, stop in the air and cool.
		local function cloud(options)
			options.Texture = Kit.address("Blast")
			options.FlipbookLayout = Enum.ParticleFlipbookLayout.Grid8x8
			options.FlipbookMode = Enum.ParticleFlipbookMode.OneShot
			options.Rotation = range(0, 360)
			options.RotSpeed = range(-35, 35)
			return Kit.emitter(self.hearth, options)
		end
		-- A flat drum over the ground: its rim throws the ring of fire outwards.
		self.hearth = Kit.anchor("Hearth", root.CFrame, holder, Vector3.new(5 * studs, 0.2, 5 * studs))
		self.fireball = cloud({
			Color = Kit.colors(Color3.new(1, 1, 1), Color3.new(1, 0.9, 0.8)),
			LightEmission = 0.06,
			Brightness = 1.3,
			Size = Kit.numbers({ { 0, 3 * studs }, { 0.2, 5.4 * studs }, { 1, 8 * studs } }),
			Transparency = Kit.numbers({ { 0, 0.1 }, { 0.6, 0.15 }, { 1, 1 } }),
			Lifetime = range(0.75, 1.3),
			Speed = range(5 * studs, 28 * studs),
			SpreadAngle = Vector2.new(68, 68),
			Acceleration = Vector3.new(0, 3 * studs, 0),
			Drag = 3.4,
			ZOffset = 0.5 * studs,
		})
		self.smoke = cloud({
			Color = Kit.colors(Color3.new(1, 0.72, 0.5), Color3.new(0.55, 0.4, 0.34)),
			LightEmission = 0.1,
			Size = Kit.numbers({ { 0, 4 * studs }, { 1, 11 * studs } }),
			Transparency = Kit.numbers({ { 0, 1 }, { 0.2, 0.5 }, { 0.6, 0.6 }, { 1, 1 } }),
			Lifetime = range(1.6, 2.6),
			Speed = range(6 * studs, 12 * studs),
			SpreadAngle = Vector2.new(35, 35),
			Acceleration = Vector3.new(0, 1.5 * studs, 0),
			Drag = 1.6,
		})
		-- Flames that burn on their foot, wherever they are looked at from.
		local function fire(options)
			options.Texture = Kit.address("Fire")
			options.FlipbookLayout = Enum.ParticleFlipbookLayout.Grid8x8
			options.FlipbookMode = Enum.ParticleFlipbookMode.Loop
			options.FlipbookFramerate = NumberRange.new(34, 46)
			options.FlipbookStartRandom = true
			options.Orientation = Enum.ParticleOrientation.FacingCameraWorldUp
			options.Color = Kit.colors(Color3.new(1, 1, 1), Color3.new(1, 0.86, 0.7), Color3.new(1, 0.5, 0.35))
			options.LightEmission = 0.2
			options.Brightness = 1.1
			options.Transparency = Kit.numbers({ { 0, 1 }, { 0.12, 0.1 }, { 0.6, 0.25 }, { 1, 1 } })
			return Kit.emitter(self.hearth, options)
		end
		local function ringed(size, speed, life, drag)
			local ring = fire({ Size = Kit.numbers({ { 0, 1.6 * size * studs }, { 0.25, 3 * size * studs }, { 1, 1.7 * size * studs } }), Lifetime = range(life * 0.75, life), Speed = range(speed * studs * 0.9, speed * studs * 1.08), Drag = drag })
			ring.Shape = Enum.ParticleEmitterShape.Cylinder
			ring.ShapeStyle = Enum.ParticleEmitterShapeStyle.Surface
			ring.ShapeInOut = Enum.ParticleEmitterShapeInOut.Outward
			ring.EmissionDirection = Enum.NormalId.Top
			return ring
		end
		self.wave = ringed(1, 15, 1.15, 2.6)
		self.storm = ringed(1.35, 24, 1.4, 2.5)
		self.left = fire({ Size = Kit.numbers({ { 0, 0.8 * studs }, { 0.3, 2 * studs }, { 1, 1.1 * studs } }), Lifetime = range(0.7, 1.3), Speed = range(0, 0.4 * studs) })
	end
	local function light(parent, color, reach)
		local lamp = Instance.new("PointLight")
		lamp.Color, lamp.Range, lamp.Brightness, lamp.Shadows = color, reach, 0, false
		lamp.Parent = parent
		return lamp
	end
	self.onBird = light(bird.part, body, 60)
	self.onGround = light(center, deep:Lerp(body, 0.6), 60)
	-- What happens once: { second, emitter, how many }.
	self.once = {
		{ M.lands, self.rise, 40 },
		{ M.opens + 0.12, self.burst, 110 },
		{ M.climbs + 0.1, self.dust, 14 },
		{ M.bursts, self.birth, 120 },
		{ M.cries + 0.1, self.burst, 50 },
		{ M.hits, self.flash, 1 },
		{ M.hits, self.hit, 260 },
		{ M.hits + 0.03, self.dust, 40 },
		{ M.reborn, self.rise, 50 },
	}
	if self.wave then
		table.insert(self.once, { M.opens + 0.14, self.wave, 46 })
		table.insert(self.once, { M.climbs + 0.12, self.wave, 46 })
		table.insert(self.once, { M.hits + 0.05, self.storm, 64 })
		table.insert(self.once, { M.hits + 0.02, self.fireball, 34 })
		table.insert(self.once, { M.hits + 0.14, self.fireball, 14 })
		table.insert(self.once, { M.hits + 0.45, self.smoke, 12 })
	end
	self.last = -1
	return self
end

function Sparks:render(T, prey, sun)
	local studs, share, root = self.studs, self.share, self.root.CFrame
	if T > M.hits - 0.1 then
		self.ground.CFrame = root * CFrame.new(prey * studs + Vector3.new(0, 0.2, 0))
	else
		self.ground.CFrame = root * CFrame.new(0, 0.2, 0)
	end
	if self.hearth then
		-- Emitters of its size and height: a flame stands on its foot.
		self.hearth.CFrame = self.ground.CFrame * CFrame.new(0, 1.1 * studs, 0)
		self.left.Enabled = T > M.hits + 0.1 and T < M.hits + 1.7
		self.left.Rate = 26 * share * (1 - smooth(M.hits + 0.8, M.hits + 1.7, T))
	end
	if sun then
		self.sky.CFrame = root * CFrame.new(sun * studs)
	end
	local falls, reborn = T < M.lands, T > M.reborn
	self.trail.Enabled = falls or reborn
	if self.trail.Enabled then
		self.feather.CFrame = root * CFrame.new((self.bird:dropAt(T, prey) + Vector3.new(0, 0.7, 0)) * studs)
	end
	self.trail.Rate = 45 * share
	self.rise.Enabled = T > M.lands and T < M.hits + 1.4
	self.rise.Rate = (10 + 40 * smooth(2.4, 4, T) * (1 - smooth(5, 6.5, T)) + 60 * smooth(M.hits - 0.6, M.hits, T)) * share
	self.shed.Enabled = T > M.opens and T < M.hits
	self.shed.Rate = (30 + 70 * smooth(M.climbs, M.soars, T)) * share
	for _, event in self.once do
		if event[1] > self.last and event[1] <= T and T - event[1] < 0.5 then
			event[2]:Emit(math.max(1, math.round(event[3] * share)))
		end
	end
	self.last = T
	local lit = smooth(M.rises, M.opens, T) * (1 - smooth(M.hits, M.hits + 0.2, T))
	self.onBird.Brightness = 3.5 * lit * (1 + 0.15 * math.noise(T * 9, 3)) + 5 * math.exp(-((T - M.opens - 0.2) / 0.3) ^ 2)
	local blast = if T > M.hits then math.exp(-(T - M.hits) * 2.6) else 0
	self.onGround.Brightness = 2.2 * smooth(M.lands, M.lands + 0.5, T) * (1 - smooth(M.hits + 0.5, M.hits + 2.4, T)) * (1 + 0.25 * math.noise(T * 7, 8)) + 14 * blast
end

return Sparks
`
export const camera=String.raw`-- The film camera of the editor: { second, eye, aim, lens }, metres.
local Look = require(script.Parent.Look)

local Camera = {}
local keys = Look.camera

local function flow(T, k, axis)
	local i = 2
	while i < #keys and keys[i][1] <= T do
		i += 1
	end
	local a, b = keys[i - 1], keys[i]
	local o, c = keys[math.max(1, i - 2)], keys[math.min(#keys, i + 1)]
	local function value(key)
		return if axis then key[k][axis] else key[k]
	end
	-- Flat where the way turns round, so it never overshoots.
	local function slope(p, q, r)
		local x = if q[1] > p[1] then (value(q) - value(p)) / (q[1] - p[1]) else 0
		local y = if r[1] > q[1] then (value(r) - value(q)) / (r[1] - q[1]) else 0
		return if x * y > 0 then 2 * x * y / (x + y) else 0
	end
	local h = b[1] - a[1]
	local w = math.clamp((T - a[1]) / h, 0, 1)
	local v, to = value(a), value(b)
	local m, n = slope(o, a, b) * h, slope(a, b, c) * h
	return v + w * (m + w * (3 * (to - v) - 2 * m - n + w * (m + n - 2 * (to - v))))
end

function Camera.at(T, stage, studs)
	local function place(k)
		return stage * (Vector3.new(flow(T, k, "X"), flow(T, k, "Y"), flow(T, k, "Z")) * studs)
	end
	return CFrame.lookAt(place(2), place(3)), flow(T, 4)
end

return Camera
`
export const phoenix=String.raw`-- Eteru Phoenix: a summoning of 17 seconds, drawn on the client.
--
--   local Phoenix = require(game.ReplicatedStorage.EteruPhoenix.Phoenix)
--   local show = Phoenix.play({
--       cframe = pad.CFrame,           -- middle of the circle on the ground, its front is where the bird looks
--       target = enemy.PrimaryPart,    -- optional: a part, an attachment or a Vector3 it dives into
--       onMoment = function(name)      -- "lands", "opens", "climbs", "sun", "cries", "dives", "hits", "reborn", "ends"
--           if name == "hits" then shakeMyCamera() end
--       end,
--   })
--   show:Stop()                        -- ends it early
--
-- Damage belongs to the server: wait Phoenix.HitsAt / speed seconds there.
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local Lighting = game:GetService("Lighting")

local ContentProvider = game:GetService("ContentProvider")

local Look = require(script.Look)
local Kit = require(script.Kit)
local Flight = require(script.Flight)
local Bird = require(script.Bird)
local Ground = require(script.Ground)
local Sky = require(script.Sky)
local Sparks = require(script.Sparks)
local Camera = require(script.Camera)

local M = Look.moments
if Kit.rich then
	-- They are there before the first feather falls.
	task.spawn(function()
		ContentProvider:PreloadAsync(Kit.addresses)
	end)
else
	warn("Eteru Phoenix: drawn in plain colours. Upload the folder pictures and enter the ids in " .. script:GetFullName() .. ".Pictures")
end

local Phoenix = { Length = M.take, HitsAt = M.hits, Moments = M }
local Show = {}
Show.__index = Show

-- How much is drawn: "high" for computers, "low" for phones.
local TIERS = {
	high = { level = 1, share = 1, wide = 1, leaves = true, segments = 8, cone = 9, licks = 24, ring = 30, left = 12, wave = 36, blast = 22, cracks = 14, threads = 90, spots = 3, boil = 4, trails = 5, rays = 64, loops = 6, streams = 18, sparks = 1 },
	medium = { level = 2, share = 0.7, wide = 1.2, leaves = true, segments = 6, cone = 7, licks = 14, ring = 22, left = 8, wave = 26, blast = 15, cracks = 10, threads = 56, spots = 2, boil = 3, trails = 3, rays = 44, loops = 5, streams = 12, sparks = 0.6 },
	low = { level = 3, share = 0.42, wide = 1.6, leaves = false, segments = 5, cone = 5, licks = 8, ring = 14, left = 5, wave = 16, blast = 9, cracks = 7, threads = 30, spots = 2, boil = 2, trails = 2, rays = 26, loops = 4, streams = 8, sparks = 0.35 },
}

local MOMENTS = {
	{ M.lands, "lands" },
	{ M.opens, "opens" },
	{ M.climbs, "climbs" },
	{ M.bursts, "sun" },
	{ M.cries, "cries" },
	{ M.leaves, "dives" },
	{ M.hits, "hits" },
	{ M.reborn, "reborn" },
}

local function tierOf(quality)
	if TIERS[quality] then
		return TIERS[quality]
	end
	return if UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled then TIERS.low else TIERS.high
end

local function placeOf(target)
	if typeof(target) == "Vector3" then
		return target
	elseif typeof(target) == "CFrame" then
		return target.Position
	elseif typeof(target) == "Instance" and target.Parent then
		if target:IsA("Attachment") then
			return target.WorldPosition
		elseif target:IsA("PVInstance") then
			return target:GetPivot().Position
		end
	end
	return nil
end

-- A place can hold a bloom that does nothing: Studio adds one of strength 0 to
-- places of the old lighting.
local function glows()
	for _, effect in Lighting:GetChildren() do
		if effect:IsA("BloomEffect") and effect.Enabled and effect.Intensity > 0 then
			return true
		end
	end
	return false
end

-- Builds a show without starting it, so a fight can prepare it early.
function Phoenix.new(options)
	assert(RunService:IsClient(), "Eteru Phoenix is drawn on the client: call it from a LocalScript.")
	options = options or {}
	local tier = tierOf(options.quality)
	local studs = 3 * (options.scale or 1)
	-- The bird looks out of the front of the frame.
	local stage = (options.cframe or CFrame.identity) * CFrame.Angles(0, math.pi, 0)
	local holder = Instance.new("Folder")
	holder.Name = "EteruPhoenixShow"
	local root = Kit.anchor("Stage", stage, holder)
	local bird = Bird.new(root, holder, studs, tier)
	local self = setmetatable({
		options = options,
		studs = studs,
		stage = stage,
		holder = holder,
		bird = bird,
		ground = Ground.new(root, holder, studs, tier),
		sky = Sky.new(root, holder, studs, tier),
		sparks = Sparks.new(root, bird, holder, studs, tier),
		prey = Vector3.zero,
		time = 0,
	}, Show)
	-- Unpacks the flight now and not in the middle of the show.
	Flight.body(M.rises)
	return self
end

function Phoenix.play(options)
	local show = Phoenix.new(options)
	show:Play()
	return show
end

function Show:Play()
	if self.running or self.gone then
		return self
	end
	local options = self.options
	self.time = options.startAt or 0
	self.holder.Parent = workspace
	if options.bloom ~= false and not glows() then
		local bloom = Instance.new("BloomEffect")
		bloom.Name = "EteruPhoenixBloom"
		bloom.Intensity, bloom.Size, bloom.Threshold = 0.7, 32, 1.15
		bloom.Parent = Lighting
		self.bloom = bloom
	end
	if options.camera then
		local camera = workspace.CurrentCamera
		self.camera = { type = camera.CameraType, lens = camera.FieldOfView }
		camera.CameraType = Enum.CameraType.Scriptable
	end
	self.running = RunService.PreRender:Connect(function(seconds)
		self:Step(seconds)
	end)
	return self
end

function Show:Step(seconds)
	local options = self.options
	local before = self.time
	local T = before + seconds * (options.speed or 1)
	self.time = T
	if T >= M.take then
		if options.onMoment then
			task.spawn(options.onMoment, "ends")
		end
		self:Stop()
		return
	end
	self:Render(T)
	for _, moment in MOMENTS do
		if moment[1] > before and moment[1] <= T and options.onMoment then
			task.spawn(options.onMoment, moment[2])
		end
	end
end

-- The whole picture at one second of the show.
function Show:Render(T)
	-- It follows its target until it strikes.
	if T < M.hits then
		local place = placeOf(self.options.target)
		if place then
			self.prey = self.stage:PointToObjectSpace(place) / self.studs
		end
	end
	local camera = workspace.CurrentCamera
	if self.camera then
		camera.CFrame, camera.FieldOfView = Camera.at(T, self.stage, self.studs)
	end
	local eye = self.stage:PointToObjectSpace(camera.CFrame.Position) / self.studs
	if T < M.opens + 1 then
		self.bird:prepare(6)
	end
	self.bird:render(T, self.prey)
	self.ground:render(T, self.prey, eye)
	self.sky:render(T, eye, self.bird)
	self.sparks:render(T, self.prey, self.sky.place)
end

function Show:Stop()
	if self.gone then
		return
	end
	self.gone = true
	if self.running then
		self.running:Disconnect()
		self.running = nil
	end
	if self.camera then
		local camera = workspace.CurrentCamera
		camera.CameraType, camera.FieldOfView = self.camera.type, self.camera.lens
	end
	if self.bloom then
		self.bloom:Destroy()
	end
	self.holder:Destroy()
end

function Show:IsPlaying()
	return self.running ~= nil
end

return Phoenix
`
export const demo=String.raw`-- Plays the summoning on the pad again and again. Delete this script when your
-- own LocalScript calls the module.
local model = script.Parent
local pad = model:WaitForChild("Pad")
local Phoenix = require(model:WaitForChild("Phoenix"))

while pad:IsDescendantOf(workspace) do
	local show = Phoenix.play({
		cframe = pad.CFrame * CFrame.new(0, -pad.Size.Y / 2, 0),
		quality = model:GetAttribute("Quality"),
		scale = model:GetAttribute("Scale"),
		speed = model:GetAttribute("Speed"),
		camera = model:GetAttribute("FilmCamera"),
	})
	while show:IsPlaying() do
		task.wait(0.2)
	end
	task.wait(1.5)
end
`
