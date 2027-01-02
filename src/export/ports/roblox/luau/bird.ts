// Luau: the bird itself. Every feather is a leaf of light on the arm of a wing.
export const bird=String.raw`--!native
--!optimize 2
local Look = require(script.Parent.Look)
local Kit = require(script.Parent.Kit)
local Flight = require(script.Parent.Flight)

local M = Look.moments
local HEADING = Look.heading
local TALL = Look.tall
local SHOULDER = Vector3.new(0, 2.35, 0)
local Z = Vector3.zAxis
local smooth, mix, wander = Kit.smooth, Kit.mix, Kit.wander
local exp, sin, cos = math.exp, math.sin, math.cos

local Bird = {}
Bird.__index = Bird

local black = Color3.new()
local deep, body, glow = Look.deep, Look.body, Look.glow
local ember = deep:Lerp(black, 0.72)
local gold = body:Lerp(glow, 0.32)
local TINTS = 5

-- Feathers from the shadow of the arm to a bright end, and the same ones when
-- the sun shines through them. The great pair takes most of its light.
local function tints(dark, middle, bright, lit)
	local low, high = {}, {}
	for step = 0, TINTS do
		local u = lit * step / TINTS
		local a, b, c = dark:Lerp(deep, u * 0.7), middle:Lerp(body, u * 0.8), bright:Lerp(glow, u * 0.75)
		low[step + 1] = Kit.colors(a, b)
		high[step + 1] = Kit.colors(b, b:Lerp(c, 0.6), c)
	end
	return low, high
end

-- What multiplies the picture of a feather in the same steps: its foot lies in
-- the shadow of the arm, the light of the sun turns it from red to gold.
local function shades(dark)
	local list = {}
	for step = 0, TINTS do
		local u = step / TINTS
		local foot = Color3.new(dark, dark * 0.7, dark * 0.56):Lerp(Color3.new(1, 0.86, 0.72), u * 0.6)
		local tip = Color3.new(1, 0.74, 0.6):Lerp(Color3.new(1, 0.9, 0.84), u)
		list[step + 1] = Kit.colors(foot, tip, tip)
	end
	return list
end

local function open(k, T)
	local u = (T - M.opens - 0.13 * k) / 0.85
	return if u <= 0 then 0 else 1 - exp(-3.1 * u) * cos(3.3 * u)
end

-- Closed wings go round the body like a cloak and meet in front of it.
local function shutOf(k, T)
	return math.max(
		1 - math.min(1, open(k, T)),
		0.62 * smooth(M.soars, M.soars + 0.6, T) * (1 - smooth(M.shows - 0.02, M.shows + 0.55, T - 0.07 * k))
	)
end

local function cloaked(p, k, shut)
	local c = 0.98 * shut
	local narrow = mix(1, (0.18 + 0.95 * smooth(-1.6, 2.1, p.Y) ^ 0.8) * (1 - 0.72 * smooth(2.4, 4.7, p.Y)), shut)
	return Vector3.new(
		sin(p.X * c) / c * narrow,
		p.Y + shut * (0.2 - 0.55 * k),
		(p.Z + (1 - cos(p.X * c)) / c - 0.9 * shut) * narrow + (if p.X > 0 then 0.05 else 0) * shut
	)
end

function Bird.new(root, holder, studs, tier)
	local self = setmetatable({ root = root, studs = studs, tier = tier }, Bird)
	self.part = Kit.anchor("Bird", root.CFrame, holder)
	self.arms, self.ahead, self.behind, self.past = {}, {}, {}, {}
	self.groups, self.loose, self.tips = {}, {}, {}
	local rich = Kit.rich
	local flame = { picture = "Flame", tile = 3.4 * studs, foot = 1.7, tip = 0.4, segments = tier.segments }
	-- Streams of fire with an end that thins out.
	local function sheet(options)
		for name, value in flame do
			options[name] = options[name] or value
		end
		return Kit.look(options)
	end
	self.sheet = sheet
	local looks = {}
	for pair = 0, Look.pairs - 1 do
		local lit = if pair == 0 then 1 else 0.55
		looks[pair] = {}
		for kind, set in
			{
				{ ember, deep:Lerp(black, 0.12), body:Lerp(glow, 0.25) },
				{ deep:Lerp(black, 0.6), deep:Lerp(body, 0.3), body:Lerp(glow, 0.4) },
			}
		do
			local low, high = tints(set[1], set[2], set[3], lit)
			looks[pair][kind] = {
				low = low,
				high = if rich then shades(({ 0.84, 0.72 })[kind]) else high,
				sheet = Kit.look({ picture = ({ "Feather", "Covert" })[kind], emission = 0.08, segments = tier.segments, foot = 1.34, tip = 1.34 }),
				foot = Kit.look({ color = low[1], emission = 0.12, segments = tier.segments, alpha = { { 0, 0.6 }, { 1, 0.95 } } }),
				tip = Kit.look({ color = high[1], emission = 0.2, segments = tier.segments, alpha = { { 0, 0.95 }, { 0.8, 0.9 }, { 1, 0.3 } } }),
				whole = Kit.look({ color = high[1], emission = 0.16, segments = tier.segments, alpha = { { 0, 0.6 }, { 0.3, 0.92 }, { 0.8, 0.88 }, { 1, 0.3 } } }),
			}
		end
	end
	local quill = Kit.look({ color = Kit.colors(gold, body), emission = 0.6, segments = 6, alpha = { { 0, 0.9 }, { 1, 0.9 } } })
	local vane = Kit.look({ color = Kit.colors(body, deep:Lerp(body, 0.4), deep), emission = 0.6, segments = 6, alpha = { { 0, 0.9 }, { 0.7, 0.8 }, { 1, 0.1 } } })
	local single = Kit.look({ picture = "Feather", emission = 0.35, segments = 6, foot = 1.3, tip = 1.3 })
	local kept, due = 0, 0
	for _, row in Look.feathers do
		local side, s, pair, lift, id, long, wide = table.unpack(row)
		due += tier.share
		if pair > 7 then
			if pair == 8 or due >= kept + 1 then
				table.insert(self.loose, { first = pair == 8, a = s * 2 * math.pi, late = lift, id = id, long = long, wide = wide, leaf = Kit.leaf(root, quill, vane, 0, single) })
			end
		elseif due >= kept + 1 then
			kept += 1
			local outer = lift < 0.05
			local look = looks[pair][if outer then 1 else 2]
			local key = pair * 2 + (if side < 0 then 1 else 2)
			local group = self.groups[key]
			if not group then
				group = { pair = pair, side = side, list = {} }
				self.groups[key] = group
			end
			local front = lift * 9 - pair * 1.2
			table.insert(group.list, {
				s = s,
				lift = lift + 0.02 * id,
				id = id,
				long = long,
				wide = wide * tier.wide,
				born = M.rises + 0.1 + 1.05 * s + 0.12 * pair + (0.115 - lift) * 2.4 + 0.2 * id + (1 - smooth(0.02, 0.05, lift)) * (0.95 + 0.15 * s),
				on = Flight.weights(s),
				look = look,
				leaf = if rich or outer and tier.leaves then Kit.leaf(self.part, look.foot, look.tip, front, look.sheet) else nil,
				strand = if rich or outer and tier.leaves then nil else Kit.strand(self.part, look.whole, front),
			})
		end
	end
	self:dress()
	self.waiting = table.clone(self.groups)
	return self
end

-- Makes the beams of some feathers ahead of time, so that the opening wings do
-- not have to wait for all of them at once.
function Bird:prepare(count)
	for key, group in self.waiting do
		for _ = 1, count do
			local f = group.list[(group.ready or 0) + 1]
			if not f then
				self.waiting[key] = nil
				return
			end
			group.ready = (group.ready or 0) + 1
			local leaf = f.leaf
			if leaf and leaf.one then
				Kit.prepare(leaf.one)
			elseif f.strand then
				Kit.prepare(f.strand)
			end
		end
		return
	end
end

-- Body, tail, crest, the fire of the dive and what burns off the wings.
function Bird:dress()
	local tier, part, root, rich, sheet = self.tier, self.part, self.root, Kit.rich, self.sheet
	local skin = Kit.look({ color = Kit.colors(deep:Lerp(black, 0.35), deep:Lerp(body, 0.2)), emission = 0.1, segments = 6, front = 1.4, alpha = { { 0, 1 }, { 1, 1 } } })
	local heart = Kit.look({ color = Kit.colors(deep:Lerp(body, 0.7), body:Lerp(glow, 0.3)), emission = 0.5, segments = 6, front = 1.9, alpha = { { 0, 0.75 }, { 1, 0.75 } } })
	local beak = Kit.look({ color = Kit.colors(gold, glow), emission = 0.8, segments = 4, front = 2, alpha = { { 0, 1 }, { 1, 1 } } })
	self.skin, self.heart = {}, {}
	for i = 1, 6 do
		if rich then
			-- Whole rows of scales on every piece of the body.
			skin = Kit.look({ picture = "Scales", emission = 0.12, segments = 6, front = 1.4, times = ({ 2, 1, 1, 2, 1, 1 })[i] })
		else
			self.heart[i] = Kit.strand(part, heart)
		end
		self.skin[i] = Kit.strand(part, skin)
	end
	self.beak = { Kit.strand(part, beak), Kit.strand(part, beak) }
	self.eye = Kit.ball("Eye", glow, part)
	local low = Kit.look({ color = Kit.colors(deep, deep:Lerp(body, 0.55)), emission = 0.35, segments = tier.segments, front = -0.5, alpha = { { 0, 0.8 }, { 1, 0.85 } } })
	local high = Kit.look({ color = Kit.colors(deep:Lerp(body, 0.55), body:Lerp(glow, 0.2), deep), emission = 0.45, segments = tier.segments, front = -0.5, alpha = { { 0, 0.85 }, { 0.6, 0.7 }, { 1, 0 } } })
	self.tail, self.crest, self.cone, self.licks = {}, {}, {}, {}
	local plume = sheet({ color = Kit.colors(Color3.new(1, 1, 0.9), Color3.new(1, 0.86, 0.7), Color3.new(1, 0.6, 0.4)), emission = 0.35, front = -0.5, run = 0.7, foot = 1, tip = 1.5, alpha = { { 0, 0.9 }, { 0.6, 0.85 }, { 1, 0 } } })
	local crown = Kit.look({ picture = "Streak", color = Kit.colors(Color3.new(1, 1, 1), Color3.new(1, 0.7, 0.4)), emission = 0.7, segments = 6, front = 1.5, foot = 1.4, alpha = { { 0, 0.9 }, { 1, 0 } } })
	for i = 1, Look.tails do
		self.tail[i] = { a = 2 * (i - 1) / (Look.tails - 1) - 1, id = i, long = (i * 0.618) % 1, wide = 0.8 + 0.4 * ((i * 0.377) % 1), leaf = Kit.leaf(root, low, high, 0, plume) }
	end
	for i = 1, 3 do
		self.crest[i] = { a = i - 2, id = i + 20, strand = Kit.strand(part, if rich then crown else Kit.look({ color = Kit.colors(gold, body, deep), emission = 0.8, segments = 6, front = 1.5, alpha = { { 0, 0.9 }, { 1, 0 } } })) }
	end
	local pressed = Kit.look({ color = Kit.colors(glow, body, deep), segments = tier.segments, front = 2.5, alpha = { { 0, 0 }, { 0.12, 0.6 }, { 1, 0 } } })
	if rich then
		pressed = sheet({ color = Kit.colors(Color3.new(1, 1, 1), Color3.new(1, 0.8, 0.55), Color3.new(1, 0.45, 0.3)), emission = 0.6, front = 2.5, run = 1.6, foot = 1.4, tip = 1.2, alpha = { { 0, 0 }, { 0.12, 0.8 }, { 1, 0 } } })
	end
	for i = 1, tier.cone do
		self.cone[i] = { a = 2 * i / tier.cone, id = i + 40, long = (i * 0.618) % 1, strand = Kit.strand(root, pressed) }
	end
	local spark = Kit.look({ color = Kit.colors(body, deep:Lerp(body, 0.5)), segments = 6, front = 0.6, alpha = { { 0, 0 }, { 1, 0.5 } } })
	local lick = Kit.look({ color = Kit.colors(deep:Lerp(body, 0.5), deep), segments = 6, front = 0.6, alpha = { { 0, 0.5 }, { 1, 0 } } })
	local tongue = sheet({ color = Kit.colors(Color3.new(1, 0.95, 0.8), Color3.new(1, 0.72, 0.5)), emission = 0.25, front = 0.6, run = 0.9, foot = 1.5, tip = 0.5, alpha = { { 0, 0 }, { 0.3, 0.9 }, { 0.7, 0.7 }, { 1, 0 } } })
	for i = 1, tier.licks do
		local s = 0.3 + 0.7 * ((i - 1) // 2 + (i * 0.618) % 1) * 2 / tier.licks
		self.licks[i] = { side = if i % 2 == 0 then 1 else -1, s = math.min(1, s), on = Flight.weights(s), id = i + 60, long = (i * 0.377) % 1, wide = 0.7 + 0.5 * ((i * 0.733) % 1), leaf = Kit.leaf(root, spark, lick, 0, tongue) }
	end
	-- Both wing tips draw lines of light into the air.
	self.trails = {}
	for i = 1, (if rich then tier.trails else 1) * 2 do
		local side, k = if i % 2 == 1 then -1 else 1, (i - 1) // 2
		local a, b = Instance.new("Attachment"), Instance.new("Attachment")
		a.Parent, b.Parent = part, part
		local trail = Instance.new("Trail")
		trail.Attachment0, trail.Attachment1 = a, b
		trail.FaceCamera = true
		trail.LightInfluence = 0
		trail.LightEmission = 1
		trail.Lifetime = 0.55 + 0.12 * (k * 2 % 3)
		trail.MinLength = 0.3
		trail.Color = Kit.colors(glow, body, deep)
		trail.Transparency = Kit.numbers({ { 0, 0.35 }, { 0.5, 0.7 }, { 1, 1 } })
		trail.WidthScale = Kit.numbers({ { 0, 1 }, { 1, 0.1 } })
		if rich then
			trail.Texture = Kit.address("Streak")
			trail.TextureMode = Enum.TextureMode.Stretch
			trail.Color = Kit.colors(Color3.new(1, 1, 1), Color3.new(1, 0.8, 0.5), deep)
			trail.Transparency = Kit.numbers({ { 0, 1 }, { 0.08, 0.05 }, { 0.5, 0.35 }, { 1, 1 } })
		end
		trail.Enabled = false
		trail.Parent = part
		local s = 1 - 0.075 * k
		table.insert(self.trails, { side = side, k = k, on = Flight.weights(s), reach = 1.6 - 0.12 * k, a = a, b = b, trail = trail })
	end
end

-- Place on the bird, in metres round its middle, to studs round its shoulders.
function Bird:near(p)
	return (p - SHOULDER) * (TALL * self.studs)
end

-- The same in the space of the whole show, "ago" seconds back.
function Bird:out(p, ago)
	local past = self.past
	local x = math.clamp(ago / 0.05, 0, #past - 1.001)
	local i = math.floor(x)
	local at = self:near(p)
	local a = past[i + 1] * at
	return a:Lerp(past[i + 2] * at, x - i)
end

-- The end of the great wing on one side.
function Bird:tip(side)
	return self.tips[side] or SHOULDER
end

function Bird:flies(T)
	return smooth(M.climbs + 0.05, M.climbs + 0.6, T) * (1 - smooth(M.shows - 0.45, M.shows + 0.25, T)) + smooth(M.leaves - 0.1, M.leaves + 0.5, T)
end

local function dives(T)
	return smooth(M.leaves + 0.6, M.hits - 0.35, T)
end

function Bird:sunlit(T)
	return smooth(M.shows, M.shows + 0.6, T) * (1 - smooth(M.leaves + 0.2, M.leaves + 0.9, T))
end

-- It draws its breath, then it cries.
local function cryAt(T)
	local u = T - M.cries
	return smooth(-0.65, -0.15, u) * (1 - smooth(-0.12, 0.06, u)), smooth(-0.05, 0.1, u) * (1 - smooth(0.62, 1, u)) * (1 + 0.05 * sin(u * 70))
end

function Bird:render(T, prey)
	local struck = T - M.hits
	if T < M.rises or struck > 0.34 then
		self:rest()
	else
		self.awake = true
		local studs = self.studs
		for j = 0, 8 do
			local frame = Flight.aimed(math.max(M.rises, math.min(T, M.hits + 0.05) - j * 0.05), prey)
			self.past[j + 1] = CFrame.new(frame.Position * studs) * frame.Rotation
		end
		self.part.CFrame = self.root.CFrame * self.past[1]
		self:drawWings(T, struck)
		self:drawBody(T, struck)
		self:drawFlames(T, struck)
	end
	self:drawLoose(T, prey)
end

function Bird:rest()
	if not self.awake then
		return
	end
	self.awake = false
	for _, group in self.groups do
		for _, f in group.list do
			if f.leaf then
				Kit.hideLeaf(f.leaf)
			else
				Kit.hide(f.strand)
			end
		end
	end
	for _, list in { self.skin, self.heart, self.beak } do
		Kit.hideAll(list)
	end
	for _, list in { self.tail, self.crest, self.cone, self.licks } do
		for _, flame in list do
			if flame.leaf then
				Kit.hideLeaf(flame.leaf)
			else
				Kit.hide(flame.strand)
			end
		end
	end
	for _, t in self.trails do
		t.trail.Enabled = false
	end
	self.eye.Transparency = 1
end

-- Heat that a stroke drives from the shoulder out to the tips.
local function flush(s, T)
	local sum = 0
	for _, stroke in Look.strokes do
		local u = (T - stroke[1]) / stroke[2] - 0.5 - 0.65 * s
		if u > -0.12 and u < 3 then
			sum += stroke[3] * smooth(-0.12, 0, u) * exp(-3.2 * math.max(0, u))
		end
	end
	return math.min(1.4, sum)
end

function Bird:drawWings(T, struck)
	local studs = TALL * self.studs
	local arms, ahead, behind = self.arms, self.ahead, self.behind
	local power = 0.86 + 0.55 * exp(-((T - M.opens - 0.25) / 0.3) ^ 2) + 0.4 * exp(-((T - M.bursts - 0.12) / 0.16) ^ 2) + 0.35 * dives(T)
	local left = 1
	if struck > 0 then
		left, power = 1 - smooth(0, 0.3, struck), power + 0.6
	end
	local lit = self:sunlit(T)
	local tint = math.round(lit * TINTS) + 1
	local heat = {}
	for i = 0, 5 do
		heat[i] = flush(i / 5, T)
	end
	-- The small pairs take turns while there are frames to spare: they hang on
	-- the body, which moves in every frame.
	local fast = T - (self.last or 0) < 0.024
	self.last = T
	self.turn = 1 + (self.turn or 0) % 2
	for _, group in self.groups do
		local pair, side = group.pair, group.side
		if fast and pair > 0 and pair % 2 ~= self.turn % 2 and struck <= 0 then
			continue
		end
		local scale = Flight.wing(pair + 1, side, T, arms, nil)
		Flight.wing(pair + 1, side, T + 0.05, nil, ahead)
		Flight.wing(pair + 1, side, T - 0.11, nil, behind)
		local shut = shutOf(pair, T)
		local shade = if pair == 0 then 1 else mix(1, 0.72, lit)
		for _, f in group.list do
			local u = (T - f.born) / 0.7
			if u <= 0 or left <= 0.04 then
				if f.leaf then
					Kit.hideLeaf(f.leaf)
				else
					Kit.hide(f.strand)
				end
				continue
			end
			local g = if u > 3 then 1 else 1 - exp(-3.4 * u) * cos(4.4 * u)
			local on = f.on
			local foot = Flight.on(arms, on)
			local d0, d1 = Flight.on(ahead, on).Unit, Flight.on(behind, on).Unit
			local a = side * (0.055 * math.noise(T * 1.7, f.id * 40) - (1 - math.min(1, g)) * (1.15 - 0.5 * f.s))
			local c, s = cos(a), sin(a)
			d0 = Vector3.new(d0.X * c - d0.Y * s, d0.X * s + d0.Y * c, d0.Z)
			d1 = Vector3.new(d1.X * c - d1.Y * s, d1.X * s + d1.Y * c, d1.Z)
			local across = Z:Cross(d1)
			local up = d1:Cross(across).Unit
			across = across.Unit * -side
			local long = f.long * scale * (0.25 + 0.75 * g)
			local p0 = foot + up * (f.lift * scale + pair * 0.3)
			local bent = across * 0.08 + up * (0.14 + 0.55 * (1 - math.min(1, g)))
			local p3 = p0 + (d1 + bent) * long
			local p1 = p0 + d0 * (long / 3)
			local p2 = p3 - (d1 * 1.4 - d0 * 0.4 + bent * 2) * (long / 3)
			if shut > 0.01 then
				p0, p1, p2, p3 = cloaked(p0, pair, shut), cloaked(p1, pair, shut), cloaked(p2, pair, shut), cloaked(p3, pair, shut)
			end
			p0, p1, p2, p3 = (p0 - SHOULDER) * studs, (p1 - SHOULDER) * studs, (p2 - SHOULDER) * studs, (p3 - SHOULDER) * studs
			local wide = f.wide * scale * studs * (0.3 + 0.7 * math.min(1, g))
			local shine = (power + 0.42 * heat[math.round(f.s * 5)]) * shade * (0.72 + 0.5 * f.id)
			local opacity = left * math.min(1, u * 2)
			if f.leaf then
				Kit.drawLeaf(f.leaf, p0, p1, p2, p3, wide, opacity, shine, 0.45)
				Kit.tintLeaf(f.leaf, f.look.low[tint], f.look.high[tint])
			else
				Kit.curve(f.strand, p0, p1, p2, p3, wide * 0.95, wide * 0.06, opacity, shine)
				Kit.tint(f.strand, f.look.high[tint])
			end
		end
	end
end

-- Body, neck and head are one curve. On the spot the head is shown from the
-- side, in flight the beak leads.
local places = {}
local function spine(T, aim)
	local bow, h = 1 - smooth(M.opens, M.opens + 0.45, T), HEADING
	local breath, cry = cryAt(T)
	local v = Vector3.new
	places[1] = v(0, 1.02 + 0.75 * bow, -0.12)
	places[2] = v(0, 1.52 + 0.35 * bow, 0)
	places[3] = v(0, 2.14, 0.1)
	places[4] = v(-0.12 * h, 2.68, 0.08):Lerp(v(0, 2.72, 0.05), aim)
	places[5] = v(-0.24 * h, 3.12, 0.05):Lerp(v(0, 3.12, 0.03), aim) + v(0.1 * h, -0.3, 0.16) * bow + v(-0.05 * h, -0.06, 0) * breath + v(-0.06 * h, 0.05, 0.05) * cry
	places[6] = v(-0.08 * h, 3.38, 0.07):Lerp(v(0, 3.4, 0.03), aim) + v(0.05 * h, -0.62, 0.3) * bow + v(-0.04 * h, -0.16, 0.04) * breath + v(0.02 * h, 0.1, 0.06) * cry
	places[7] = v(0.3 * h, 3.27, 0.1):Lerp(v(0, 3.76, 0.03), aim) + v(-0.2 * h, -0.9, 0.36) * bow + v(-0.14 * h, -0.4, 0.06) * breath + v(0.1 * h, 0.46, 0.1) * cry
	return cry
end

local middle = Vector3.new(0, 2.3, 0)
local function spineAt(at, stout)
	local g = math.clamp(at, 0, 1) * 6
	local i = math.min(5, math.floor(g))
	local u = g - i
	local a, b, c, d = places[math.max(1, i)], places[i + 1], places[i + 2], places[math.min(7, i + 3)]
	local p = (b * 2 + (c - a) * u + (a * 2 - b * 5 + c * 4 - d) * (u * u) + (b * 3 - a - c * 3 + d) * (u * u * u)) * 0.5
	return middle + (p - middle) * stout
end

local cuts = { 0, 0.16, 0.31, 0.46, 0.64, 0.8, 0.875 }
local girths = { 0.02, 0.3, 0.45, 0.27, 0.11, 0.155, 0.115 }

function Bird:drawBody(T, struck)
	local aim = self:flies(T)
	local cry = spine(T, aim)
	local stout = mix(1, 1.75, smooth(M.opens, M.opens + 0.7, T))
	local thick = 2 * stout * TALL * self.studs
	-- It is drawn from the tail to the beak, and gone when it strikes.
	local grown = (T - M.rises - 0.1) * 1.05
	local seen = if struck > 0 then 0 else 1
	local shine = 1 + 0.9 * dives(T) + 0.35 * self:sunlit(T)
	for i = 1, 6 do
		local from, to = cuts[i], cuts[i + 1]
		local step = (to - from) / 3
		local opacity = seen * math.clamp((grown - from) * 4, 0, 1)
		local a, b, c, d = self:near(spineAt(from, stout)), self:near(spineAt(from + step, stout)), self:near(spineAt(from + step * 2, stout)), self:near(spineAt(to, stout))
		Kit.through(self.skin[i], a, b, c, d, girths[i] * thick, girths[i + 1] * thick, opacity, shine)
		local pulse, heart = 0.4 + 0.08 * sin(T * 9 - i), self.heart[i]
		if heart then
			Kit.through(heart, a, b, c, d, girths[i] * thick * pulse, girths[i + 1] * thick * pulse, opacity * 0.9, shine)
		end
	end
	-- The halves of the beak turn away from one another when it cries.
	local a, b = self:near(spineAt(0.875, stout)), self:near(spineAt(1, stout))
	local way = b - a
	local side = way:Cross(Z)
	side = if side.Magnitude > 1e-3 then side.Unit * way.Magnitude * 0.42 * cry else Vector3.zero
	local opacity = seen * math.clamp((grown - 0.85) * 5, 0, 1)
	for i, half in self.beak do
		local to = b + side * (if i == 1 then 1 else -1)
		Kit.curve(half, a, a:Lerp(to, 0.33), a:Lerp(to, 0.67), to, 0.115 * thick * (if cry > 0.1 then 0.6 else 1), 0.01, opacity, shine + cry)
	end
	local eye = self.eye
	local size = 0.045 * thick * (1 + 0.8 * cry)
	eye.Size = Vector3.one * size
	eye.CFrame = self.part.CFrame * CFrame.new(self:near(spineAt(0.835, stout)) + Vector3.new(0, 0, 0.075 * thick))
	eye.Transparency = 1 - opacity
	self.head = a
	self.beakEnd = b
end

function Bird:drawFlames(T, struck)
	local studs = self.studs
	local fly = self:flies(T)
	local stout = mix(1, 1.75, smooth(M.opens, M.opens + 0.7, T))
	local shut = 1 - math.min(1, open(0, T))
	local seen = if struck > 0 then 0 else 1
	local lit = self:sunlit(T)
	local ground = 0.05 * studs
	for _, f in self.tail do
		local a, long = f.a, 3.9 + 1.7 * f.long
		local function at(v)
			local p = Vector3.new(
				0.09 * a + a * (0.5 + 3 * v) * v * mix(1, 0.12, shut) * (1 - 0.72 * fly),
				2.3 + (-1.22 + 0.7 * shut) * stout - long * v * mix(1, 0.4, shut),
				-0.1 - 0.3 * v
			)
			local out = self:out(p, (0.1 + 0.22 * fly) * v) + wander(T * 1.2 - v * 0.7 + f.id, f.id * 3) * (0.34 * v * studs)
			return Vector3.new(out.X, math.max(ground, out.Y), out.Z)
		end
		Kit.leafThrough(f.leaf, at(0), at(0.333), at(0.667), at(1), (0.5 + 0.35 * fly) * 2 * f.wide * studs, seen * 0.85 * smooth(3.2, 4.1, T), 1.1 + 0.5 * dives(T) + 0.2 * lit)
	end
	local _, cry = cryAt(T)
	for _, f in self.crest do
		local a = f.a
		local base = spineAt(0.8 + 0.03 * a, stout)
		local function at(v)
			local still = Vector3.new(-HEADING * (0.25 + 0.5 * v) * v, (0.85 - 0.4 * a) * v, -0.1 * a * v) * (1 + 0.7 * cry)
			return self:near(base + still:Lerp(Vector3.new(a * 0.5 * v, -0.3 * v, 0.3 * v), fly) * stout + wander(T * 1.3 - v * 0.7, f.id * 3) * (0.12 * v))
		end
		Kit.through(f.strand, at(0), at(0.333), at(0.667), at(1), 0.34 * studs, 0.05, seen * smooth(3.2, 4.1, T), 1.2)
	end
	-- Pressed air glows in a cone ahead of the beak and closes round the body.
	local pressed = seen * smooth(M.leaves + 0.75, M.hits - 0.3, T)
	for _, f in self.cone do
		if pressed <= 0.04 then
			Kit.hide(f.strand)
		else
			local function at(v)
				local r, turn = 0.05 + 1.25 * v ^ 0.85, f.a * math.pi + v * 1.6 * HEADING + T * 3
				return self:out(Vector3.new(cos(turn) * r, 5.2 - (6.4 + 1.6 * f.long) * v, sin(turn) * r), 0.13 * v) + wander(T * 1.4 - v * 0.7, f.id * 3) * (0.3 * v * studs)
			end
			Kit.through(f.strand, at(0), at(0.333), at(0.667), at(1), 0.5 * studs, 1.3 * studs, pressed * 0.8, 1.5)
		end
	end
	-- What burns off the long feathers of the great pair.
	local arms, reach = self.arms, self.ahead
	local cloak = shutOf(0, T)
	for _, side in { -1, 1 } do
		local scale = Flight.wing(1, side, T, arms, reach)
		local calm = (1 - 0.45 * smooth(M.leaves + 0.7, M.hits - 0.4, T)) * (1 - 0.6 * smooth(M.climbs + 0.5, M.soars - 0.2, T) * (1 - smooth(M.shows, M.shows + 0.6, T)))
		for _, f in self.licks do
			if f.side ~= side then
				continue
			end
			local opacity = seen * 0.8 * smooth(0, 0.6, T - M.opens - 0.35 - 1.2 * f.s) * calm
			if opacity <= 0.04 then
				Kit.hideLeaf(f.leaf)
				continue
			end
			local foot, way = Flight.on(arms, f.on), Flight.on(reach, f.on).Unit
			local long = 1.6 * mix(0.72, 1, smooth(0.42, 0.66, f.s)) * scale * Look.slender
			local function at(v)
				local p = foot + way * (long * (0.55 + (0.7 + 0.55 * f.long) * v))
				if cloak > 0.01 then
					p = cloaked(p, 0, cloak)
				end
				return self:out(p, (0.05 + 0.08 * fly) * v * 2) + (wander(T * 1.4 - v * 0.8, f.id * 3) * 0.55 + Vector3.new(0, 0.55, 0)) * (v * v * studs)
			end
			Kit.leafThrough(f.leaf, at(0), at(0.333), at(0.667), at(1), 0.8 * f.wide * studs, opacity, 1.1)
		end
		for _, t in self.trails do
			if t.side ~= side then
				continue
			end
			local foot, way = Flight.on(arms, t.on), Flight.on(reach, t.on).Unit * (t.reach * scale * Look.slender)
			-- The thread of light lies in the middle of its picture.
			local tip, inside = foot + way * (if Kit.rich then 1.15 else 0.9), foot + way * 0.62
			if cloak > 0.01 then
				tip, inside = cloaked(tip, 0, cloak), cloaked(inside, 0, cloak)
			end
			t.a.Position, t.b.Position = self:near(tip), self:near(inside)
			if t.k == 0 then
				self.tips[side] = tip
			end
			t.trail.Enabled = seen > 0 and T > M.opens + 1.6
		end
	end
end

-- The feather that falls first, those that the opening wings shake off, and
-- the one that is reborn out of the ash.
function Bird:dropAt(T, prey)
	if T > M.reborn - 0.2 then
		local w = math.clamp((T - M.reborn) / (M.take - M.reborn), 0, 1)
		local up, free = w * w * (3 - 2 * w), (1 - w) * w
		return Vector3.new(prey.X, prey.Y * (1 - up), prey.Z)
			+ Vector3.new((2.1 * sin(0.5) * up + 3.4 * sin(w * 8) * free) * HEADING, 11 * mix(up, w * w, 0.35), 2.6 * sin(w * 6 + 1) * free)
	end
	local u = math.clamp(T / M.lands, 0, 1)
	return Vector3.new(2.1 * sin(6.4 * u + 0.5) * (1 - u) * HEADING, 11 * (1 - u) + 0.45 * cos(12.8 * u + 1) * (1 - u) * u, 0.8 * sin(5 * u) * (1 - u))
end

function Bird:drawLoose(T, prey)
	local studs = self.studs
	for _, f in self.loose do
		local at, lean, round, opacity, power = nil, 0, 0, 0, 1.7
		if f.first then
			at = self:dropAt(T, prey) - Vector3.new(0, 0.12, 0)
			local k = math.clamp(T / M.lands, 0, 1)
			lean, round = 1.05 * cos(6.4 * k + 0.5) * (1 - k * k) * HEADING, 1.3 * sin(8 * k) * (1 - k)
			opacity = 1 - smooth(1.9, 2.5, T)
			if T > M.reborn - 0.1 then
				local w = math.clamp((T - M.reborn) / (M.take - M.reborn), 0, 1)
				at = Vector3.new(at.X, math.max(prey.Y + 0.06, at.Y), at.Z)
				lean = (mix(1.45, 0.12, smooth(0, 0.22, w)) + 0.8 * smooth(0.7, 1, w) + 0.55 * sin(w * 11) * (1 - w) * smooth(0.15, 0.4, w)) * HEADING
				round = 5.2 * sin(w * 7) * (1 - w) * w
				opacity = smooth(M.reborn - 0.1, M.reborn + 0.6, T) * (1 - smooth(M.take - 0.8, M.take, T))
			end
			power = if Kit.rich then 1.1 else 2
		else
			local s = T - (M.opens + 0.12 + 0.3 * f.late)
			local life = 1.7 + 1.1 * f.id
			if s > 0 and s < life * 1.1 then
				local swing = sin(s * 3.6 + f.id * 20)
				local r = (3.5 + 7.5 * f.id) * (1 - exp(-2.4 * s))
				at = Vector3.new(cos(f.a) * r + 0.25 * swing * s, 6 + 5 * (f.late - 0.25) * (1 - exp(-3 * s)) - (1 + 0.8 * f.id) * s - 0.25 * s * s, sin(f.a) * r * 0.35)
				at = Vector3.new(at.X, math.max(0.05, at.Y), at.Z)
				lean, round = 0.9 * swing + cos(f.a) * 1.2, s * 2 + f.id * 6
				opacity = 1 - smooth(0.6, 1.05, s / life)
			end
		end
		if opacity <= 0.04 then
			Kit.hideLeaf(f.leaf)
			continue
		end
		local up = Vector3.new(sin(lean), cos(lean), 0)
		local side = Vector3.new(cos(lean) * cos(round), -sin(lean) * cos(round), sin(round))
		local function place(v)
			return (at + up * (v * f.long) + side * (0.12 * f.long * sin(v * 2.6))) * studs
		end
		Kit.leafThrough(f.leaf, place(0), place(0.333), place(0.667), place(1), f.wide * studs * (0.55 + 0.45 * math.abs(cos(round))), opacity, power)
	end
end

return Bird
`
