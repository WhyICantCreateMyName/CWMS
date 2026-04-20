using System;
using System.Collections.Generic;

namespace CWMS_API.Models;

public partial class Role
{
    public short RoleId { get; set; }

    public string RoleName { get; set; } = null!;

    [System.Text.Json.Serialization.JsonIgnore]
    public virtual ICollection<User> Users { get; set; } = new List<User>();

}
