// Luau: the circle that is written on the ground, its flames and the crater.
export const ground=String.raw`--!native
--!optimize 2
local Look = require(script.Parent.Look)
local Kit = require(script.Parent.Kit)

local M = Look.moments
local HEADING = Look.heading
local RIM = 3.35
local smooth, mix, wander = Kit.smooth, Kit.mix, Kit.wander
local exp, sin, cos, pi = math.exp, math.sin, math.cos, math.pi
local deep, body, glow = Look.deep, Look.body, Look.glow

local Ground = {}
Ground.__index = Ground

-- Rings that run over the ground: { moment, seconds, metres, strength }.
local shocks = {
	{ M.lands, 0.9, 4.4, 0.7 },
	{ M.opens + 0.18, 1.2, 13, 0.8 },
	{ M.climbs + 0.12, 1.2, 15, 1 },
	{ M.hits, 1.1, 13, 1.2, true },
	{ M.hits + 0.16, 1.3, 18, 1, true },
}
for i = 1, 3 do
	local stroke = Look.strokes[i]
	table.insert(shocks, { stroke[1] + 0.6 * stroke[2], 0.9, 6, 0.6 })
end

-- Strokes of one sign on a grid of two by three, picked by the seed.
local corners = { { -1, -1.5 }, { 1, -1.5 }, { -1, 0 }, { 1, 0 }, { -1, 1.5 }, { 1, 1.5 }, { 0, 1.5 }, { 0, -1.5 } }

function Ground.new(root, holder, studs, tier)
	local self = setmetatable({ root = root, studs = studs }, Ground)
	local dice = Random.new(Look.seed)
	local ink = Kit.look({ color = Kit.colors(body:Lerp(glow, 0.5), body:Lerp(glow, 0.7)), segments = 8, alpha = { { 0, 1 }, { 1, 1 } } })
	local thin = Kit.look({ color = Kit.colors(body, body:Lerp(glow, 0.4)), segments = 2, alpha = { { 0, 0.9 }, { 1, 0.9 } } })
	self.rims = { { r = 1, list = Kit.ring(root, 8, ink), wide = 0.09 }, { r = 0.74, list = Kit.ring(root, 8, ink), wide = 0.07 }, { r = 1.1, list = Kit.ring(root, Look.signs, thin), wide = 0.045, dashed = true } }
	self.star, self.signs = {}, {}
	for i = 1, Look.star[1] do
		self.star[i] = Kit.strand(root, thin)
	end
	for i = 1, Look.signs do
		local first = dice:NextInteger(1, 8)
		local second = (first + dice:NextInteger(1, 6)) % 8 + 1
		local list = { { corners[first], corners[second], Kit.strand(root, ink) } }
		if tier.level < 3 then
			table.insert(list, { corners[second], corners[(second + dice:NextInteger(1, 5)) % 8 + 1], Kit.strand(root, ink) })
		end
		self.signs[i] = list
	end
	local tongue = Kit.look({ color = Kit.colors(glow:Lerp(body, 0.4), body, deep, deep), segments = 6, alpha = { { 0, 0.15 }, { 0.12, 0.8 }, { 0.6, 0.6 }, { 1, 0 } } })
	self.flames = {}
	local function flame(role, a, r, at)
		table.insert(self.flames, { role = role, a = a, r = r, at = at, x = dice:NextNumber(), y = dice:NextNumber(), z = dice:NextNumber(), id = #self.flames + 1, strand = Kit.strand(root, tongue) })
	end
	for i = 1, tier.ring do
		local a = (i + dice:NextNumber(-0.3, 0.3)) / tier.ring * 2 * pi
		local near = math.abs(math.atan2(sin(a), cos(a))) / pi
		flame("rim", a, RIM * dice:NextNumber(0.96, 1.05), M.lands + 0.35 + 0.45 * near)
	end
	for _ = 1, tier.left do
		flame("left", dice:NextNumber(0, 2 * pi), dice:NextNumber(0.3, 3.4), M.hits + dice:NextNumber(0.1, 0.5))
	end
	for i = 1, tier.blast do
		flame("blast", (i + dice:NextNumber(-0.4, 0.4)) / tier.blast * 2 * pi, dice:NextNumber(0.2, 1.5), dice:NextNumber(0, 0.12))
	end
	for i = 1, tier.wave do
		flame("wave", (i + dice:NextNumber(-0.4, 0.4)) / tier.wave * 2 * pi, 0, 0)
	end
	-- Cracks of the crater, each one runs out of the middle in two bends.
	local crack = Kit.look({ color = Kit.colors(glow, body, deep), segments = 6, alpha = { { 0, 1 }, { 0.6, 0.8 }, { 1, 0 } } })
	self.cracks = {}
	for i = 1, tier.cracks do
		self.cracks[i] = { a = (i + dice:NextNumber(-0.35, 0.35)) / tier.cracks * 2 * pi, long = dice:NextNumber(2.6, 5.8), bend = dice:NextNumber(-0.7, 0.7), strand = Kit.strand(root, crack) }
	end
	self.rings = {}
	local wave = Kit.look({ color = Kit.colors(body:Lerp(glow, 0.5), body:Lerp(glow, 0.5)), segments = 8, alpha = { { 0, 1 }, { 1, 1 } } })
	for i = 1, 3 do
		self.rings[i] = Kit.ring(root, 10, wave)
	end
	local soot = Kit.anchor("Soot", root.CFrame, holder, Vector3.new(0.06, 11 * studs, 11 * studs))
	soot.Shape = Enum.PartType.Cylinder
	soot.Material = Enum.Material.Basalt
	soot.Color = Color3.fromRGB(12, 9, 8)
	self.soot = soot
	return self
end

function Ground:render(T, prey)
	local studs = self.studs
	local low = Vector3.new(0, 0.05 * studs + 0.05, 0)
	local on, after = T - M.lands, T - M.hits
	-- The incantation: fire runs out of the feather along the star, then round
	-- both rims. It flares when the wings open and again under the dive.
	local here = if after < 0 and on > 0 then 1 else 0
	local power = 0.95 + 1.5 * exp(-((T - M.opens - 0.1) / 0.3) ^ 2) - 0.5 * smooth(8, 8.8, T) + 0.9 * smooth(M.hits - 0.8, M.hits - 0.05, T)
	local turn = -HEADING * (0.5 + T * 0.11)
	for _, rim in self.rims do
		if here == 0 then
			Kit.hideAll(rim.list)
		else
			Kit.drawRing(rim.list, low, RIM * rim.r * studs, rim.wide * studs, if rim.dashed then 0.7 else 1, power, turn, math.clamp((on * 1.35 - 0.42) / 0.58, 0, 1))
		end
	end
	local points, skip = Look.star[1], Look.star[2]
	local written = math.clamp(on * 1.35 / 0.42, 0, 1)
	for i, line in self.star do
		if here == 0 then
			Kit.hide(line)
		else
			local a = turn + i / points * 2 * pi
			local b = a + skip / points * 2 * pi
			local r = RIM * 0.74 * studs
			local from, to = low + Vector3.new(cos(a) * r, 0, sin(a) * r), low + Vector3.new(cos(b) * r, 0, sin(b) * r)
			local half = from:Lerp(to, 0.5)
			from, to = half:Lerp(from, written), half:Lerp(to, written)
			Kit.curve(line, from, from:Lerp(to, 0.33), from:Lerp(to, 0.67), to, 0.06 * studs, 0.06 * studs, 0.9, power)
		end
	end
	for i, sign in self.signs do
		local a = turn + i / #self.signs * 2 * pi
		local lit = here * smooth(0, 0.2, on * 1.35 - 0.42 - 0.58 * i / #self.signs)
		local out, along = Vector3.new(cos(a), 0, sin(a)), Vector3.new(-sin(a), 0, cos(a))
		local middle = low + out * (RIM * 0.87 * studs)
		local size = 0.11 * studs
		for _, stroke in sign do
			local p, q = stroke[1], stroke[2]
			local from, to = middle + (along * p[1] + out * p[2]) * size, middle + (along * q[1] + out * q[2]) * size
			Kit.curve(stroke[3], from, from:Lerp(to, 0.33), from:Lerp(to, 0.67), to, 0.05 * studs, 0.05 * studs, lit, power * 1.1)
		end
	end
	self:drawFlames(T, prey)
	local aim = Vector3.new(prey.X, prey.Y, prey.Z) * studs + low
	for i, crack in self.cracks do
		local run = crack.long * (1 - exp(-math.max(0, after) * 4.4))
		local opacity = if after > 0 then smooth(3, 1.2, after) else 0
		if opacity <= 0.04 then
			Kit.hide(crack.strand)
		else
			local function at(v)
				local a = crack.a + crack.bend * 0.35 * sin(v * 5 + i)
				return aim + Vector3.new(cos(a), 0, sin(a)) * (run * v * studs)
			end
			Kit.through(crack.strand, at(0.04), at(0.36), at(0.68), at(1), 0.34 * studs * exp(-after * 0.5), 0.03, opacity, 0.7 + 1.6 * exp(-after * 1.4))
		end
	end
	local dark = if after > 0 then math.min(1, after * 9) * (1 - smooth(2, 3.1, after)) else 0
	self.soot.Transparency = 1 - 0.75 * dark
	self.soot.CFrame = self.root.CFrame * CFrame.new(aim - Vector3.new(0, 0.04, 0)) * CFrame.Angles(0, 0, pi / 2)
	-- At most three rings run at a time.
	local free = 1
	for _, shock in shocks do
		local u = (T - shock[1]) / shock[2]
		if u > 0 and u < 1 and free <= #self.rings then
			local at = if shock[5] then aim else low
			Kit.drawRing(self.rings[free], at, shock[3] * (1 - exp(-3.2 * u)) * studs, (0.5 - 0.42 * u) * shock[4] * studs, (1 - u) ^ 1.5, 1.4 * shock[4], u)
			free += 1
		end
	end
	for i = free, #self.rings do
		Kit.hideAll(self.rings[i])
	end
end

function Ground:drawFlames(T, prey)
	local studs = self.studs
	-- Before the bird comes the fire is drawn in and up, under the dive it
	-- reaches for it.
	local pull = smooth(2.05, 3.2, T) * (1 - smooth(3.9, 4.12, T))
	local push = smooth(4, 4.25, T) * (1 - smooth(4.7, 5.7, T))
	local meet = smooth(M.hits - 0.8, M.hits - 0.05, T)
	local last = T > 13
	local begun = if last then M.hits + 0.06 elseif T > 7 then M.climbs + 0.12 else M.opens + 0.14
	local s = T - begun
	for _, f in self.flames do
		local at, opacity, wide, power
		if f.role == "wave" then
			local u = s / (if last then 1.25 else 1.05)
			opacity = if u <= 0 or u >= 1 then 0 else smooth(0, 0.08, u) * smooth(1, 0.35, u)
			if opacity > 0.04 then
				local far = (if last then 14 else 10) * (1 - exp(-2 * s)) * (0.92 + 0.16 * f.x) + 2.4
				local tall = (if last then 3 else 2.2) * (0.6 + 0.8 * f.y) * exp(-0.7 * s)
				local from = if last then prey else Vector3.zero
				wide, power = 1.7 * (0.7 + 0.6 * f.z), 1.3
				at = function(v)
					local a, r = f.a + HEADING * v * 0.12, far - 1.2 * v
					return from + Vector3.new(cos(a) * r, 0.02 + tall * v, sin(a) * r) + wander(T * 1.15 - v + f.y * 9, f.id * 5) * (0.35 * v)
				end
			end
		elseif f.role == "blast" then
			-- The strike throws a crown of fire up that opens and falls apart.
			local u = (T - M.hits - f.at) / (0.95 + 0.5 * f.y)
			opacity = if u <= 0 or u >= 1 then 0 else smooth(0, 0.06, u) * smooth(1, 0.45, u)
			if opacity > 0.04 then
				local rise = 1 - exp(-4.2 * u)
				local tall, out = (6 + 8 * f.x) * rise, (1.6 + 4.6 * f.y) * rise
				wide, power = (1.5 + 1.1 * f.z) * (1 - 0.4 * u), 0.95 - 0.3 * u
				at = function(v)
					local w = v * (1 - 0.25 * u) + 0.12 * u
					local a, r = f.a + HEADING * 0.5 * v, f.r + out * w * w
					return prey + Vector3.new(cos(a) * r, 0.02 + tall * w * (1 - 0.35 * u * w), sin(a) * r) + wander(T * 1.3 - v + f.y * 9, f.id * 5) * (0.5 * v)
				end
			end
		else
			local left = f.role == "left"
			if left then
				opacity = smooth(f.at, f.at + 0.25, T) * (1 - smooth(M.hits + 0.8 + 0.6 * f.y, M.hits + 1.6 + 0.45 * f.y, T))
			else
				opacity = if T > M.hits + 0.05 then 0 else smooth(f.at, f.at + 0.25, T) * (1 - 0.6 * smooth(5.2, 6.4, T) + 0.6 * smooth(M.hits - 0.8, M.hits - 0.1, T)) * (1 - 0.45 * pull)
			end
			if opacity > 0.04 then
				local reach = if left then 0 else meet
				local tall = (if left then 1.5 else 1.25) * (0.6 + 0.8 * f.x) * (1 - 0.45 * push + 1.9 * pull + 1.3 * reach)
				local from = if left then prey else Vector3.zero
				wide, power = (if left then 0.9 else 0.66) * (0.7 + 0.6 * f.z), 1.1 + 0.6 * reach
				at = function(v)
					local a = f.a + HEADING * (0.35 + push + 2.2 * pull + 1.2 * reach) * v * 0.5
					local r = f.r + push * v * 1.8 - (1.9 * pull + 1.1 * reach) * v * (0.5 + 0.5 * v)
					return from + Vector3.new(cos(a) * r, 0.02 + tall * v, sin(a) * r) + wander(T * 1.05 - v * 0.8 + f.y * 9, f.id * 5) * (0.2 * v)
				end
			end
		end
		if opacity > 0.04 then
			Kit.through(f.strand, at(0) * studs, at(0.333) * studs, at(0.667) * studs, at(1) * studs, wide * studs, 0.05, opacity, power)
		else
			Kit.hide(f.strand)
		end
	end
end

return Ground
`
