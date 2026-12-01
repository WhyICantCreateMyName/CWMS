api_version = 4

local Set = require('lib/set')

function setup()
  return {
    properties = {
      weight_name                   = 'duration',
      max_speed_for_map_matching    = 70/3.6,
      u_turn_penalty                = 60,      
      continue_straight_at_waypoint = true,
      use_turn_restrictions         = true,  
    },
    
    vehicle_height = 4.2,
    vehicle_length = 16.5,
    vehicle_weight_tons = 45,

    access_tag_blacklist = Set{
      'no',
      'private',
      'agricultural',
      'forestry',
      'emergency',
      'hgv=no',
      'truck=no'
    },

    speeds = {
      motorway        = 70,
      motorway_link   = 35,
      trunk           = 50,
      trunk_link      = 30,
      primary         = 40,
      primary_link    = 25,
      secondary       = 30,
      secondary_link  = 20,
      tertiary        = 20,
      tertiary_link   = 15,
      unclassified    = 15,
      residential     = 10,
      living_street   = 10,
      service         = 10,
      default         = 10
    }
  }
end

function process_node(profile, node, result)
  local barrier = node:get_value_by_key('barrier')
  if barrier and barrier ~= '' then
    if barrier ~= 'gate' and barrier ~= 'toll_booth' and barrier ~= 'entrance' then
      result.barrier = true
    end
  end

  local traffic_signal = node:get_value_by_key('highway')
  if traffic_signal == 'traffic_signals' then
    result.traffic_lights = true
  end
end

function process_way(profile, way, result)
  local highway = way:get_value_by_key('highway')
  if not highway or highway == '' then return end

  local speed = profile.speeds[highway] or profile.speeds.default
  if not speed then return end

  local access = way:get_value_by_key('access')
  local truck = way:get_value_by_key('truck')
  local hgv = way:get_value_by_key('hgv')

  if profile.access_tag_blacklist[access] or 
     profile.access_tag_blacklist[truck] or 
     profile.access_tag_blacklist[hgv] or 
     hgv == 'no' or truck == 'no' then
    return
  end

  local maxheight = tonumber(string.match(way:get_value_by_key('maxheight') or '', "^%s*(%d+%.?%d*)"))
  if maxheight and maxheight < profile.vehicle_height then return end

  local maxweight = tonumber(string.match(way:get_value_by_key('maxweight') or '', "^%s*(%d+%.?%d*)"))
  if maxweight and maxweight < profile.vehicle_weight_tons then return end

  local maxlength = tonumber(string.match(way:get_value_by_key('maxlength') or '', "^%s*(%d+%.?%d*)"))
  if maxlength and maxlength < profile.vehicle_length then return end

  result.forward_mode = mode.driving
  result.backward_mode = mode.driving
  
  local oneway = way:get_value_by_key('oneway')
  if oneway == 'yes' or oneway == '1' or oneway == 'true' then
    result.backward_mode = mode.inaccessible
  elseif oneway == '-1' or oneway == 'reverse' then
    result.forward_mode = mode.inaccessible
  end

  local maxspeed = tonumber(string.match(way:get_value_by_key('maxspeed') or '', "^%s*(%d+%.?%d*)"))
  if maxspeed and maxspeed < speed then
    speed = maxspeed
  end

  result.forward_speed = speed
  result.backward_speed = speed

  local name = way:get_value_by_key('name')
  local ref = way:get_value_by_key('ref')
  if ref and ref ~= '' then
    result.name = ref
  elseif name and name ~= '' then
    result.name = name
  end

  if way:get_value_by_key('junction') == 'roundabout' then
    result.roundabout = true
  end
end

function process_turn(profile, turn)
end

return {
  setup = setup,
  process_node = process_node,
  process_way = process_way,
  process_turn = process_turn
}