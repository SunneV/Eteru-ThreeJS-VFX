// Luau: the sun out of two pictures. One face of plasma always lies below,
// others well up over it at an angle of their own and sink again, so it boils
// and never repeats; the fire round its edge grows and dies the same way.
export const disc=String.raw`--!native
--!optimize 2
local Look = require(script.Parent.Look)
local Kit = require(script.Parent.Kit)

local WIDE = 2.3 -- radii that the picture of the corona reaches
local smooth = Kit.smooth
local sin, pi = math.sin, math.pi

local Disc = {}
Disc.__index = Disc

function Disc.new(root, tier)
	local self = setmetatable({ boil = {}, crown = {} }, Disc)
	local over = Kit.look({ picture = "Sun", emission = 0, segments = 1, front = 1, steps = 24 })
	local crown = Kit.look({ picture = "Corona", emission = 0.55, segments = 1, front = -3, steps = 24 })
	self.face = Kit.strand(root, Kit.look({ picture = "Sun", emission = 0, segments = 1 }))
	for i = 1, tier.boil do
		self.boil[i] = Kit.strand(root, over, i)
	end
	for i = 1, tier.boil + 1 do
		self.crown[i] = Kit.strand(root, crown, -i)
	end
	self.halo = Kit.strand(root, Kit.look({ picture = "Glow", color = Kit.colors(Look.deep, Look.deep), emission = 0.9, segments = 1, front = -9, steps = 24 }))
	self.all = { self.face, self.halo, table.unpack(self.boil) }
	table.move(self.crown, 1, #self.crown, #self.all + 1, self.all)
	return self
end

-- A new angle for every life of a layer.
local function angleOf(layer, life)
	return (sin(layer * 12.9898 + life * 78.233) * 43758.5453) % 1 * 2 * pi
end

-- given: how far its light went over into the bird, answer: how it flares under
-- the cry.
-- hot: how far it still glows white from its birth.
function Disc:render(T, c, r, right, up, opacity, corona, given, drained, answer, hot)
	local storm = Look.storm
	local shine = 1.12 - 0.42 * given - 0.35 * drained + 0.3 * answer + 7 * hot
	Kit.card(self.face, c, right, up, r, T * 0.035, opacity, shine)
	local count = #self.boil
	for i, strand in self.boil do
		local age = T * 0.36 * storm[4] + i / count
		local life = math.floor(age)
		age -= life
		-- What wells up is hotter than what lies below.
		Kit.card(strand, c, right, up, r, angleOf(i, life) + 0.12 * age, opacity * 0.8 * sin(pi * age) ^ 1.6, shine * (1.25 - 0.25 * age))
	end
	count = #self.crown
	local flare = corona * (1 + 0.5 * answer + 0.25 * given)
	for i, strand in self.crown do
		local age = T * 0.55 * storm[4] + i / count
		local life = math.floor(age)
		age -= life
		-- Its foot stays hidden behind the edge while it grows.
		local size = 0.84 + 0.17 * smooth(0, 1, age) * math.min(1.25, 0.6 + 0.4 * flare)
		Kit.card(strand, c, right, up, r * WIDE * size, angleOf(i + 40, life), opacity * math.min(1, flare) * 0.75 * sin(pi * age), 1.15 * math.min(1.6, flare))
	end
	Kit.card(self.halo, c, right, up, r * 2.7, 0, opacity * 0.1 * math.min(1, corona) * (1 + answer), 0.7 + 0.5 * answer)
end

function Disc:rest()
	Kit.hideAll(self.all)
end

return Disc
`
