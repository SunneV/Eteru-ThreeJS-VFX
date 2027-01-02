// Luau: the sun that bursts behind the summit, and the streams of fire that
// the bird throws ahead and tears out of it again.
export const sky=String.raw`--!native
--!optimize 2
local Look = require(script.Parent.Look)
local Kit = require(script.Parent.Kit)
local Disc = require(script.Parent.Disc)

local M = Look.moments
local HEADING = Look.heading
local SUN, KINDLED = 13.5, M.bursts - 1.15
local SUMMIT = Look.summit
local smooth, mix, wander = Kit.smooth, Kit.mix, Kit.wander
local exp, sin, cos, pi = math.exp, math.sin, math.cos, math.pi
local deep, body, glow = Look.deep, Look.body, Look.glow
local black = Color3.new()
local gold = body:Lerp(glow, 0.4)

local Sky = {}
Sky.__index = Sky

function Sky.new(root, holder, studs, tier)
	local self = setmetatable({ root = root, studs = studs }, Sky)
	local dice = Random.new(Look.seed + 7)
	local storm = Look.storm
	-- The pictures of the sun take the place of its threads, rays and veils.
	local rich = Kit.rich
	if rich then
		self.disc = Disc.new(root, tier)
	end
	local ball = Kit.ball("Sun", deep, holder)
	self.ball, self.veils = ball, {}
	for i, size in if rich then {} else { 1.03, 1.08, 1.16 } do
		self.veils[i] = { size = size, part = Kit.ball("Veil", deep:Lerp(body, 0.35), holder), clear = ({ 0.8, 0.9, 0.95 })[i] }
	end
	-- The surface boils: bright threads well up, drift and sink again.
	local thread = Kit.look({ color = Kit.colors(deep:Lerp(body, 0.3), body:Lerp(glow, 0.12), deep:Lerp(body, 0.3)), emission = 0.6, segments = 7, front = 1, alpha = { { 0, 0 }, { 0.3, 0.9 }, { 0.7, 0.9 }, { 1, 0 } } })
	local grain = Kit.look({ color = Kit.colors(deep:Lerp(black, 0.7), deep:Lerp(black, 0.6)), emission = 0, segments = 5, front = 0.8, alpha = { { 0, 0 }, { 0.3, 0.7 }, { 0.7, 0.7 }, { 1, 0 } } })
	local spot = Kit.look({ color = Kit.colors(deep:Lerp(black, 0.88), deep:Lerp(black, 0.88)), emission = 0, segments = 4, front = 1.5, alpha = { { 0, 0 }, { 0.3, 0.85 }, { 0.7, 0.85 }, { 1, 0 } } })
	self.threads = {}
	for i = 1, if rich then 0 else tier.threads + math.max(0, tier.spots + math.round(3 * storm[1])) do
		local dark = i > tier.threads
		self.threads[i] = {
			dark = dark,
			z = dice:NextNumber(-0.85, 0.85),
			a = dice:NextNumber(0, 2 * pi),
			way = dice:NextNumber(-0.9, 0.9),
			long = if dark then dice:NextNumber(0.1, 0.18) else dice:NextNumber(0.25, 0.62),
			wide = if dark then dice:NextNumber(0.07, 0.11) else dice:NextNumber(0.03, 0.075) * (if i % 2 == 0 then 2.2 else 1),
			phase = dice:NextNumber(),
			rate = (if dark then 0.05 else dice:NextNumber(0.25, 0.5)) * storm[4],
			strand = Kit.strand(root, if dark then spot elseif i % 2 == 0 then grain else thread),
		}
	end
	local ray = Kit.look({ color = Kit.colors(body:Lerp(glow, 0.3), body, deep), segments = 6, front = -4, alpha = { { 0, 0.4 }, { 0.3, 0.22 }, { 1, 0 } } })
	self.rays = {}
	for i = 1, if rich then 0 else tier.rays do
		self.rays[i] = { a = (i + dice:NextNumber(-0.4, 0.4)) / tier.rays * 2 * pi, id = dice:NextNumber(0, 40), strand = Kit.strand(root, ray) }
	end
	-- A thread of light has soft flesh round it: its picture is wider than it.
	local fiery = Color3.new(1, 0.84, 0.58)
	local loop = Kit.look({ picture = "Streak", foot = 9, tip = 9, tile = 9 * studs, run = 0.35, color = if rich then Kit.colors(fiery, fiery) else Kit.colors(body, deep:Lerp(body, 0.4), body), segments = 14, front = 1, alpha = { { 0, 0.85 }, { 0.5, 0.45 }, { 1, 0.85 } } })
	self.loops = {}
	for i = 1, tier.loops do
		self.loops[i] = { a = (i + dice:NextNumber(0.1, 0.9)) / tier.loops * 2 * pi, w = dice:NextNumber(0.1, 0.24), phase = dice:NextNumber(), rate = dice:NextNumber(0.1, 0.17), strand = Kit.strand(root, loop), inner = Kit.strand(root, loop) }
	end
	local limb = Kit.look({ picture = "Streak", foot = 3, tip = 3, color = Kit.colors(body, body), segments = 10, front = 0.5, alpha = { { 0, 0.7 }, { 1, 0.7 } } })
	self.limb, self.wave = Kit.ring(root, 12, limb), Kit.ring(root, 12, limb)
	-- With pictures a ray is a soft light drawn long: one runs through the middle
	-- to both sides.
	local star = if rich
		then Kit.look({ picture = "Glow", color = Kit.colors(body, glow, body), segments = 4, front = 4, alpha = { { 0, 1 }, { 0.5, 0.35 }, { 1, 1 } } })
		else Kit.look({ color = Kit.colors(glow, body:Lerp(glow, 0.5), deep), segments = 2, front = 4, alpha = { { 0, 1 }, { 0.3, 0.5 }, { 1, 0 } } })
	self.star = {}
	local points = if rich then 7 else 14
	for i = 1, points do
		self.star[i] = { a = (i + dice:NextNumber(-0.3, 0.3)) / points * (if rich then 1 else 2) * pi, long = dice:NextNumber(0.35, 1), strand = Kit.strand(root, star) }
	end
	local stream = Kit.look({ picture = "Streak", foot = 2.6, tip = 1.5, tile = 5 * studs, run = 0.8, color = Kit.colors(if rich then glow else gold, body, deep), segments = tier.segments + 6, alpha = { { 0, 0 }, { 0.1, 0.8 }, { 0.6, 0.5 }, { 1, 0 } } })
	self.streams = {}
	for i = 1, tier.streams do
		self.streams[i] = { x = (i * 0.618) % 1, y = dice:NextNumber(), z = dice:NextNumber(), w = dice:NextNumber(), late = dice:NextNumber(), id = i, strand = Kit.strand(root, stream) }
	end
	return self
end

-- It stands behind the summit of the flight, wherever one looks from.
function Sky:middle(eye)
	local way = Vector3.new(SUMMIT.X - eye.X, 0, SUMMIT.Z - eye.Z)
	way = if way.Magnitude > 1e-3 then way.Unit else Vector3.zAxis
	return SUMMIT + way * 27 + Vector3.new(0, 4.4, 0)
end

-- Radius in metres, strength, corona, how white it glows, how far it is drained.
local function lifeOf(T)
	local u, k = (T - M.bursts) / 1.05, (T - KINDLED) / (M.bursts - KINDLED)
	if k <= 0 or T > M.hits then
		return 0, 0, 0, 0, 0
	end
	if u <= 0 then
		return 1.5 * smooth(0, 0.72, k) * (1 - 0.84 * smooth(0.8, 1, k)) * (1 + 0.1 * sin(T * 47)), smooth(0, 0.2, k), 0.3, 0.8, 0
	end
	local drained = smooth(M.leaves + 0.35, M.hits - 0.12, T)
	local grown = mix(0.03, 1, 1 - exp(-3.7 * u) * cos(3.3 * u)) * (1 - 0.5 * drained * drained) * (1 - smooth(0.86, 1, drained))
	return SUN * grown, 1, smooth(0, 0.35, u) * 0.8 + 0.2 * smooth(0.3, 1, u) + 0.8 * exp(-3 * u) + 0.25 * drained, exp(-(T - M.bursts) / 0.2), drained
end

function Sky:render(T, eye, bird)
	local studs = self.studs
	local radius, burns, corona, white, drained = lifeOf(T)
	local middle = self:middle(eye)
	self.place = middle
	self:drawStreams(T, middle, radius, bird)
	if burns <= 0.02 or radius < 0.02 then
		self:rest()
		return
	end
	self.awake = true
	local c, r = middle * studs, radius * studs
	local toEye = (eye - middle).Unit
	local right = Vector3.yAxis:Cross(toEye).Unit
	local up = toEye:Cross(right)
	local function on(a, far)
		return c + (right * cos(a) + up * sin(a)) * (r * far)
	end
	-- Its light goes over into the wings: it darkens while they shine.
	local given = bird:sunlit(T)
	local color = deep:Lerp(body, 0.16):Lerp(black, 0.36 + 0.24 * given + 0.2 * drained):Lerp(glow, white * white)
	-- With its picture the ball only burns while it is white.
	self.ball.Transparency = if self.disc then 1 - smooth(0.05, 0.5, white) else 0
	self.ball.Color = color
	self.ball.Size = Vector3.one * (2 * r)
	self.ball.CFrame = self.root.CFrame * CFrame.new(c)
	for _, veil in self.veils do
		veil.part.Transparency = veil.clear + (1 - veil.clear) * 0.5 * given
		veil.part.Size = Vector3.one * (2 * r * (1 + (veil.size - 1) * corona))
		veil.part.CFrame = self.ball.CFrame
	end
	local since = T - M.cries
	local answer = smooth(0.42, 0.62, since) * exp(-1.9 * math.max(0, since - 0.55))
	if self.disc then
		self.disc:render(T, c, r, right, up, math.min(1, burns) * smooth(0.55, 0.15, white), corona, given, drained, answer, exp(-math.max(0, T - M.bursts) / 0.4))
	end
	local clock = T * Look.storm[4]
	for _, t in self.threads do
		local age = (T * t.rate + t.phase) % 1
		local spin = t.a + clock * 0.06
		local flat = math.sqrt(1 - t.z * t.z)
		-- Only what is turned towards the eye is drawn.
		local front = cos(spin) * flat
		local opacity = (if t.dark then 1 else math.min(1, 1.6 * sin(pi * age))) * smooth(0.12, 0.4, front) * smooth(3, 8, radius) * (1 - 0.35 * given)
		if opacity <= 0.04 then
			Kit.hide(t.strand)
			continue
		end
		local x, y = sin(spin) * flat, t.z
		local lean = t.way + 0.5 * sin(clock * 0.7 + t.phase * 9)
		local dx, dy = cos(lean) * t.long, sin(lean) * t.long
		local function at(v)
			local px, py = x + dx * v, y + dy * v + 0.05 * sin(v * 9 + clock * 1.6 + t.phase * 20)
			local depth = math.sqrt(math.max(0, 1 - px * px - py * py))
			return c + (right * px + up * py + toEye * depth) * (r * 1.012)
		end
		Kit.through(t.strand, at(-0.5), at(-0.167), at(0.167), at(0.5), t.wide * r, t.wide * r * 0.7, opacity, if t.dark then 1 else 0.95 + 0.4 * answer)
	end
	Kit.drawRing(self.limb, c, r * 1.002, 0.03 * r * (1 + 0.8 * given), if self.disc then 0.6 * given else math.min(1, burns), 0.8 + 0.4 * given + 0.6 * answer, 0, 1, right, up)
	for _, ray in self.rays do
		local swing = math.noise(ray.id, T * 0.55)
		local long = (0.12 + 0.62 * math.max(0, 0.45 + swing)) * corona * Look.storm[3] * (1 + 1.3 * answer)
		local a, bend = ray.a, 0.14 * math.noise(ray.id + 9, T * 0.4)
		Kit.through(ray.strand, on(a, 0.97), on(a + bend * 0.2, 0.97 + long * 0.33), on(a + bend * 0.6, 0.97 + long * 0.67), on(a + bend, 0.97 + long), 0.1 * r, 0.02 * r, smooth(0.5, 4, radius), 0.8 + answer)
	end
	-- Loops of plasma stand on two feet, rise, thin out and let go.
	for _, l in self.loops do
		local age = (T * l.rate + l.phase) % 1
		local high = (0.1 + 0.92 * l.w) * Look.storm[2] * smooth(0, 0.55, age) * (1 + 0.5 * smooth(0.6, 1, age))
		local opacity = smooth(0, 0.12, age) * (1 - smooth(0.72, 1, age)) * smooth(5, 10, radius)
		for i, strand in { l.strand, l.inner } do
			local w, h = l.w * (if i == 1 then 0.8 else 0.6), high * (if i == 1 then 1 else 0.74)
			-- It writhes: its shoulders wander, each on its own.
			local bent, tall = 0.9 * w * math.noise(l.a * 7 + i * 3, T * 0.7), 1 + 0.8 * math.noise(l.a * 9 + 4 + i * 5, T * 0.6)
			local thick = if self.disc then 0.013 * (if i == 1 then 1.2 else 0.8) else 0.016
			Kit.curve(strand, on(l.a - w, 0.99), on(l.a - w * 1.35 + bent, 1 + h * tall), on(l.a + w * 1.35 + bent, 1 + h * (2 - tall)), on(l.a + w, 0.99), thick * r, thick * r, opacity * (if i == 1 then 1 else 0.7), if self.disc then 1.3 else 1)
		end
	end
	if since > 0 and since < 1.1 then
		Kit.drawRing(self.wave, c, r * since * 1.9, (0.05 + 0.05 * since) * r, exp(-since * 2.1) * (if self.disc then 0.6 else 1), 1.2, since, 1, right, up)
	else
		Kit.hideAll(self.wave)
	end
	-- While it glows white it throws a star.
	local flare = math.min(21, radius * 5 + 70 * math.max(0, white - 0.6)) * studs
	for _, s in self.star do
		local way = right * cos(s.a) + up * sin(s.a)
		local from, to = c + toEye * (r * 1.02), c + toEye * (r * 1.02) + way * (flare * s.long)
		local wide0, wide1 = flare * 0.06, 0.02
		if self.disc then
			-- The light of the picture is spent at two thirds of its way.
			local reach = way * (flare * (0.75 + 0.75 * s.long))
			from, to = from - reach, from + reach
			wide0, wide1 = flare * 0.2, flare * 0.2
		end
		Kit.curve(s.strand, from, from:Lerp(to, 0.33), from:Lerp(to, 0.67), to, wide0, wide1, smooth(0.1, 0.6, white) * burns, if self.disc then 12 else 1.6)
	end
end

function Sky:rest()
	if self.awake == false then
		return
	end
	self.awake = false
	self.ball.Transparency = 1
	if self.disc then
		self.disc:rest()
	end
	for _, veil in self.veils do
		veil.part.Transparency = 1
	end
	for _, list in { self.threads, self.rays, self.star } do
		for _, item in list do
			Kit.hide(item.strand)
		end
	end
	for _, l in self.loops do
		Kit.hide(l.strand)
		Kit.hide(l.inner)
	end
	Kit.hideAll(self.limb)
	Kit.hideAll(self.wave)
end

-- Ribbons of fire. They climb round the closed wings, run ahead of the bird
-- into the point where the sun bursts, and are torn out of it by the dive.
function Sky:drawStreams(T, middle, radius, bird)
	local studs = self.studs
	for _, s in self.streams do
		local at, u, wide = nil, -1, 0.24
		local turn = s.x * 2 * pi
		if T < 5.5 then
			local begun, span = 2.25 + 1.2 * s.late, 0.8 + 0.3 * s.z
			u = (T - begun) / span
			at = function(v)
				local w = u * 1.6 - 0.8 * v
				local a = turn + HEADING * (w * 4.2 + s.z)
				local r = 1.05 + 0.75 * s.y + 1.5 * w * w
				return (Vector3.new(cos(a) * r, 0.05 + 5.6 * math.max(0, w) * (0.7 + 0.5 * s.w), sin(a) * r) + wander(w + s.x * 9, s.id * 7) * 0.16) * studs
			end
		elseif T < 10.5 then
			u = (T - KINDLED + 0.5 - 0.6 * s.late) / 1.02
			wide = 0.4
			if u > 0 and u < 1 then
				local tip = bird:out(bird:tip(if s.x < 0.5 then -1 else 1), 0) / studs
				at = function(v)
					local q = math.clamp(u * 1.7 - v * 0.7, 0, 1)
					local a = turn + HEADING * (5.5 + s.w) * q * q
					local far = 4.6 * (1 - q) * smooth(0.1, 0.55, q) * (0.6 + 0.8 * s.y)
					return (tip:Lerp(middle, q * q * (3 - 2 * q)) + Vector3.new(cos(a), sin(a), 0) * far + wander(q * 0.6 + s.x * 9, s.id * 7) * (0.4 * (1 - q) * q)) * studs
				end
			end
		else
			u = (T - M.leaves - 0.1 - 0.85 * s.late) / (0.8 + 0.25 * s.z)
			wide = 0.4
			if u > 0 and u < 1 then
				local r = math.max(1, radius) * 0.93
				at = function(v)
					local q = math.clamp(u * 1.7 - v * 0.7, 0, 1)
					local a = turn + HEADING * (1.5 + s.w) * q * q
					local far = r * mix(1, 0.05, q * q) * (1 + 0.55 * s.y * sin(pi * q))
					local home = bird:out(Vector3.new(0, 3.4, 0), 0.16 * (1 - q)) / studs
					return (middle:Lerp(home, q * q * (1.7 - 0.7 * q)) + Vector3.new(cos(a), sin(a), 0) * far + wander(q * 0.6 + s.x * 9, s.id * 7) * (0.5 * sin(pi * q))) * studs
				end
			end
		end
		if at and u > 0 and u < 1 then
			-- Drawn from its head to its end.
			Kit.through(s.strand, at(0), at(0.333), at(0.667), at(1), wide * studs, 0.1 * studs, smooth(0, 0.12, u) * smooth(1, 0.75, u), 1.1)
		else
			Kit.hide(s.strand)
		end
	end
end

return Sky
`
