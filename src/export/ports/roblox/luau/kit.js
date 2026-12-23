// Luau: the few shapes that everything of a native Roblox effect is drawn
// with. Beams need no texture, so a package works without any upload.
export const kit=String.raw`--!native
--!optimize 2
-- Shapes of light drawn with Beams. Every strand is one Bezier curve between
-- two attachments, made when it is shown for the first time.
local Kit = {}

local STEPS = 10
local X, Y = Vector3.xAxis, Vector3.yAxis

function Kit.smooth(a, b, x)
	local u = math.clamp((x - a) / (b - a), 0, 1)
	return u * u * (3 - 2 * u)
end

function Kit.mix(a, b, u)
	return a + (b - a) * u
end

-- Smooth wandering of flames and ribbons.
function Kit.wander(turn, id)
	local w = turn * 2 * math.pi
	local x, y, z = id * 1.71, id * 2.93 + 1.7, id * 4.17 + 4.1
	return Vector3.new(
		0.56 * math.sin(w + x * 6.1) + 0.29 * math.sin(2 * w + y * 7.7),
		0.56 * math.sin(w + y * 6.1) + 0.29 * math.sin(z * 7.7 - 3 * w),
		0.56 * math.sin(z * 6.1 - w) + 0.29 * math.sin(2 * w + x * 7.7)
	)
end

local function sequence(points, convert)
	local keys = table.create(#points)
	for i, point in points do
		keys[i] = convert(point)
	end
	return keys
end

function Kit.colors(...)
	local list = { ... }
	local last = #list - 1
	local keys = table.create(#list)
	for i, color in list do
		keys[i] = ColorSequenceKeypoint.new((i - 1) / last, color)
	end
	return ColorSequence.new(keys)
end

function Kit.numbers(points)
	return NumberSequence.new(sequence(points, function(point)
		return NumberSequenceKeypoint.new(point[1], point[2])
	end))
end

-- How a group of strands looks. alpha: { {place, opacity}, ... } along it.
function Kit.look(options)
	local fades = table.create(STEPS)
	for step = 1, STEPS do
		fades[step] = NumberSequence.new(sequence(options.alpha, function(point)
			return NumberSequenceKeypoint.new(point[1], 1 - point[2] * step / STEPS)
		end))
	end
	return {
		color = options.color,
		fades = fades,
		emission = options.emission or 1,
		segments = options.segments or 8,
		front = options.front or 0,
		power = options.power or 1,
	}
end

-- A CFrame whose RightVector points along the curve, as a Beam reads it.
local function aimed(at, way)
	local side = way:Cross(math.abs(way.Y) > 0.99 and X or Y).Unit
	return CFrame.fromMatrix(at, way, side:Cross(way), side)
end

function Kit.strand(part, look, front)
	return { part = part, look = look, front = look.front + (front or 0), shown = false, step = 0, power = 0 }
end

local function make(strand, from)
	local look, part = strand.look, strand.part
	local beam = Instance.new("Beam")
	beam.FaceCamera = true
	beam.LightInfluence = 0
	beam.LightEmission = look.emission
	beam.Segments = look.segments
	beam.ZOffset = strand.front
	beam.Color = look.color
	beam.Enabled = false
	if not from then
		from = Instance.new("Attachment")
		from.Parent = part
	end
	local to = Instance.new("Attachment")
	to.Parent = part
	beam.Attachment0, beam.Attachment1 = from, to
	beam.Parent = part
	strand.beam, strand.from, strand.to = beam, from, to
end

function Kit.hide(strand)
	if strand.shown then
		strand.shown = false
		strand.beam.Enabled = false
	end
end

local function show(strand, opacity, power)
	local beam = strand.beam
	local step = math.clamp(math.ceil(opacity * STEPS - 0.5), 1, STEPS)
	if step ~= strand.step then
		strand.step = step
		beam.Transparency = strand.look.fades[step]
	end
	local bright = math.round((power or 1) * strand.look.power * 12) / 12
	if bright ~= strand.power then
		strand.power = bright
		beam.Brightness = bright
	end
	if not strand.shown then
		strand.shown = true
		beam.Enabled = true
	end
end

function Kit.tint(strand, color)
	if strand.beam and strand.color ~= color then
		strand.color = color
		strand.beam.Color = color
	end
end

-- One curve from its four points of control.
function Kit.curve(strand, p0, p1, p2, p3, wide0, wide1, opacity, power)
	if opacity <= 0.04 then
		return Kit.hide(strand)
	end
	local a, b = p1 - p0, p3 - p2
	local m, n = a.Magnitude, b.Magnitude
	if m < 1e-3 or n < 1e-3 then
		return Kit.hide(strand)
	end
	if not strand.beam then
		make(strand)
	end
	local beam = strand.beam
	strand.from.CFrame = aimed(p0, a / m)
	strand.to.CFrame = aimed(p3, b / n)
	beam.CurveSize0, beam.CurveSize1 = m, n
	beam.Width0, beam.Width1 = wide0, wide1
	show(strand, opacity, power)
end

-- One curve through four places, a third of the way apart.
function Kit.through(strand, a, b, c, d, wide0, wide1, opacity, power)
	Kit.curve(strand, a, (b * 18 - a * 5 - c * 9 + d * 2) / 6, (a * 2 - b * 9 + c * 18 - d * 5) / 6, d, wide0, wide1, opacity, power)
end

-- A leaf: narrow at its foot, widest at two fifths, a point at its end. Two
-- beams share the attachment in the middle.
function Kit.leaf(part, foot, tip, front)
	return { low = Kit.strand(part, foot, front), high = Kit.strand(part, tip, front), shown = false }
end

function Kit.hideLeaf(leaf)
	Kit.hide(leaf.low)
	Kit.hide(leaf.high)
end

function Kit.drawLeaf(leaf, p0, p1, p2, p3, wide, opacity, power, foot)
	if opacity <= 0.04 then
		return Kit.hideLeaf(leaf)
	end
	local low, high = leaf.low, leaf.high
	-- Cut the curve at two fifths.
	local a, b, c = p0:Lerp(p1, 0.4), p1:Lerp(p2, 0.4), p2:Lerp(p3, 0.4)
	local d, e = a:Lerp(b, 0.4), b:Lerp(c, 0.4)
	local middle = d:Lerp(e, 0.4)
	Kit.curve(low, p0, a, d, middle, wide * (foot or 0.4), wide, opacity, power)
	if not low.shown then
		return Kit.hide(high)
	end
	if not high.beam then
		make(high, low.to)
	end
	local last = p3 - c
	local n = last.Magnitude
	if n < 1e-3 then
		return Kit.hide(high)
	end
	local beam = high.beam
	high.to.CFrame = aimed(p3, last / n)
	beam.CurveSize0, beam.CurveSize1 = (e - middle).Magnitude, n
	beam.Width0, beam.Width1 = wide, wide * 0.04
	show(high, opacity, power)
end

function Kit.leafThrough(leaf, a, b, c, d, wide, opacity, power, foot)
	Kit.drawLeaf(leaf, a, (b * 18 - a * 5 - c * 9 + d * 2) / 6, (a * 2 - b * 9 + c * 18 - d * 5) / 6, d, wide, opacity, power, foot)
end

-- A flat circle out of arcs. open: how much of it is drawn, from 0 to 1.
function Kit.ring(part, count, look)
	local arcs = table.create(count)
	for i = 1, count do
		arcs[i] = Kit.strand(part, look)
	end
	return arcs
end

function Kit.hideAll(strands)
	for _, strand in strands do
		Kit.hide(strand)
	end
end

function Kit.drawRing(arcs, middle, radius, wide, opacity, power, turn, open, right, up)
	local count = #arcs
	right, up = right or X, up or Vector3.zAxis
	local each = 2 * math.pi / count
	for i, arc in arcs do
		local a = (turn or 0) + (i - 1) * each
		local part = math.clamp((open or 1) * count - (i - 1), 0, 1)
		local b = a + each * part
		local reach = 4 / 3 * math.tan((b - a) / 4) * radius
		local ca, sa, cb, sb = math.cos(a), math.sin(a), math.cos(b), math.sin(b)
		local p0 = middle + right * (ca * radius) + up * (sa * radius)
		local p3 = middle + right * (cb * radius) + up * (sb * radius)
		Kit.curve(arc, p0, p0 + (up * ca - right * sa) * reach, p3 - (up * cb - right * sb) * reach, p3, wide, wide, part > 0.02 and opacity or 0, power)
	end
end

-- An invisible part that carries attachments and particles.
function Kit.anchor(name, frame, parent, size)
	local part = Instance.new("Part")
	part.Name = name
	part.Anchored = true
	part.CanCollide = false
	part.CanQuery = false
	part.CanTouch = false
	part.CastShadow = false
	part.Transparency = 1
	part.Size = size or Vector3.one
	part.CFrame = frame
	part.Parent = parent
	return part
end

function Kit.ball(name, color, parent)
	local part = Kit.anchor(name, CFrame.identity, parent)
	part.Shape = Enum.PartType.Ball
	part.Material = Enum.Material.Neon
	part.Color = color
	return part
end

-- Particles with the texture that every ParticleEmitter starts with.
function Kit.emitter(parent, options)
	local emitter = Instance.new("ParticleEmitter")
	emitter.Enabled = false
	emitter.LightInfluence = 0
	emitter.LightEmission = 1
	emitter.Rate = 0
	for name, value in options do
		emitter[name] = value
	end
	emitter.Parent = parent
	return emitter
end

return Kit
`
